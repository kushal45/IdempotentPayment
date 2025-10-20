import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { DynamodbService } from '../dynamodb/dynamodb.service';
import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { TransactionDto } from './dto/payment.dto';
import { v4 as uuidv4 } from 'uuid';

interface UserBalance {
  userId: string;
  balance: number;
  version: number;
}

interface Transaction {
  idempotentKey: string;
  userId: string;
  amount: number;
  type: 'credit' | 'debit';
  status: 'completed' | 'processing';
  timestamp: string;
  transactionId: string;
}

@Injectable()
export class PaymentService {
  private readonly USERS_TABLE = 'Users';
  private readonly TRANSACTIONS_TABLE = 'Transactions';

  constructor(private readonly dynamodbService: DynamodbService) {}

  /**
   * Task 1: Retrieve Current Balance Function
   * Retrieves the current balance for a specified user from DynamoDB
   */
  async getCurrentBalance(userId: string): Promise<{ balance: number }> {
    const docClient = this.dynamodbService.getDocumentClient();

    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: this.USERS_TABLE,
          Key: { userId },
        })
      );

      if (!result.Item) {
        // If user doesn't exist, return balance of 0
        return { balance: 0 };
      }

      return { balance: result.Item.balance || 0 };
    } catch (error) {
      throw new Error(`Failed to retrieve balance: ${error.message}`);
    }
  }

  /**
   * Task 2: Transact Function
   * Processes transactions in an idempotent way with race condition handling
   */
  async processTransaction(transactionData: TransactionDto): Promise<{ 
    success: boolean; 
    newBalance: number; 
    transactionId: string; 
  }> {
    const docClient = this.dynamodbService.getDocumentClient();
    const { idempotentKey, userId, amount, type } = transactionData;
    const transactionAmount = parseFloat(amount);
    
    // Validate amount is positive
    if (transactionAmount <= 0) {
      throw new BadRequestException('Transaction amount must be positive');
    }
    
    const transactionId = uuidv4();

    // Check for existing transaction with same idempotent key
    const existingTransaction = await this.getExistingTransaction(idempotentKey);
    if (existingTransaction) {
      if (existingTransaction.status === 'completed') {
        // Return the result of the previous transaction
        const currentBalance = await this.getCurrentBalance(userId);
        return {
          success: true,
          newBalance: currentBalance.balance,
          transactionId: existingTransaction.transactionId,
        };
      }
      throw new ConflictException('Transaction is already being processed');
    }

    // Create transaction record to ensure idempotency
    try {
      await docClient.send(
        new PutCommand({
          TableName: this.TRANSACTIONS_TABLE,
          Item: {
            idempotentKey,
            userId,
            amount: transactionAmount,
            type,
            status: 'processing',
            timestamp: new Date().toISOString(),
            transactionId,
          },
          ConditionExpression: 'attribute_not_exists(idempotentKey)',
        })
      );
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        throw new ConflictException('Duplicate transaction detected');
      }
      throw error;
    }

    // Process the transaction with retry logic for race conditions
    const maxRetries = 5;
    let retries = 0;

    while (retries < maxRetries) {
      try {
        const newBalance = await this.updateUserBalance(userId, transactionAmount, type);
        
        // Mark transaction as completed
        await docClient.send(
          new UpdateCommand({
            TableName: this.TRANSACTIONS_TABLE,
            Key: { idempotentKey },
            UpdateExpression: 'SET #status = :status',
            ExpressionAttributeNames: { '#status': 'status' },
            ExpressionAttributeValues: { ':status': 'completed' },
          })
        );

        return {
          success: true,
          newBalance,
          transactionId,
        };
      } catch (error) {
        if (error instanceof ConditionalCheckFailedException && retries < maxRetries - 1) {
          retries++;
          // Add exponential backoff
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 100));
          continue;
        }
        
        // If we can't complete the transaction, mark it as failed and clean up
        try {
          await docClient.send(
            new UpdateCommand({
              TableName: this.TRANSACTIONS_TABLE,
              Key: { idempotentKey },
              UpdateExpression: 'SET #status = :status',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: { ':status': 'failed' },
            })
          );
        } catch (cleanupError) {
          console.error('Failed to mark transaction as failed:', cleanupError);
        }
        
        throw error;
      }
    }

    throw new Error('Transaction failed after maximum retries');
  }

  private async getExistingTransaction(idempotentKey: string): Promise<Transaction | null> {
    const docClient = this.dynamodbService.getDocumentClient();

    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: this.TRANSACTIONS_TABLE,
          Key: { idempotentKey },
        })
      );

      return result.Item as Transaction || null;
    } catch (error) {
      console.error('Error checking existing transaction:', error);
      return null;
    }
  }

  private async updateUserBalance(
    userId: string, 
    amount: number, 
    type: 'credit' | 'debit'
  ): Promise<number> {
    const docClient = this.dynamodbService.getDocumentClient();

    // Get current user data or create new user
    const getUserResult = await docClient.send(
      new GetCommand({
        TableName: this.USERS_TABLE,
        Key: { userId },
      })
    );

    const currentBalance = getUserResult.Item?.balance || 0;
    const currentVersion = getUserResult.Item?.version || 0;
    const newBalance = type === 'credit' 
      ? currentBalance + amount 
      : currentBalance - amount;

    // Prevent negative balance
    if (newBalance < 0) {
      throw new BadRequestException('Insufficient balance');
    }

    try {
      if (getUserResult.Item) {
        // Update existing user with optimistic locking
        await docClient.send(
          new UpdateCommand({
            TableName: this.USERS_TABLE,
            Key: { userId },
            UpdateExpression: 'SET balance = :newBalance, version = version + :inc',
            ConditionExpression: 'version = :currentVersion',
            ExpressionAttributeValues: {
              ':newBalance': newBalance,
              ':currentVersion': currentVersion,
              ':inc': 1,
            },
          })
        );
      } else {
        // Create new user
        await docClient.send(
          new PutCommand({
            TableName: this.USERS_TABLE,
            Item: {
              userId,
              balance: newBalance,
              version: 1,
            },
            ConditionExpression: 'attribute_not_exists(userId)',
          })
        );
      }

      return newBalance;
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        throw new ConflictException('Race condition detected, please retry');
      }
      throw error;
    }
  }
}