import { Injectable, OnModuleInit } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

@Injectable()
export class DynamodbService implements OnModuleInit {
  private client: DynamoDBClient;
  private docClient: DynamoDBDocumentClient;

  constructor() {
    this.client = new DynamoDBClient({
      region: 'us-east-1',
      endpoint: 'http://localhost:8000',
      credentials: {
        accessKeyId: 'dummy',
        secretAccessKey: 'dummy',
      },
    });
    
    this.docClient = DynamoDBDocumentClient.from(this.client);
  }

  async onModuleInit() {
    console.log('DynamoDB service initialized');
  }

  getDocumentClient(): DynamoDBDocumentClient {
    return this.docClient;
  }

  getClient(): DynamoDBClient {
    return this.client;
  }
}