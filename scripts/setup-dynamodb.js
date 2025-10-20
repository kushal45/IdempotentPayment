const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { CreateTableCommand, ListTablesCommand } = require('@aws-sdk/client-dynamodb');

const client = new DynamoDBClient({
  region: 'us-east-1',
  endpoint: 'http://localhost:8000',
  credentials: {
    accessKeyId: 'dummy',
    secretAccessKey: 'dummy',
  },
});

async function createTables() {
  try {
    // Check existing tables
    const listResult = await client.send(new ListTablesCommand({}));
    console.log('Existing tables:', listResult.TableNames);

    // Create Users table if it doesn't exist
    if (!listResult.TableNames.includes('Users')) {
      await client.send(new CreateTableCommand({
        TableName: 'Users',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' }
        ],
        AttributeDefinitions: [
          { AttributeName: 'userId', AttributeType: 'S' }
        ],
        BillingMode: 'PAY_PER_REQUEST'
      }));
      console.log('Created Users table');
    } else {
      console.log('Users table already exists');
    }

    // Create Transactions table if it doesn't exist
    if (!listResult.TableNames.includes('Transactions')) {
      await client.send(new CreateTableCommand({
        TableName: 'Transactions',
        KeySchema: [
          { AttributeName: 'idempotentKey', KeyType: 'HASH' }
        ],
        AttributeDefinitions: [
          { AttributeName: 'idempotentKey', AttributeType: 'S' }
        ],
        BillingMode: 'PAY_PER_REQUEST'
      }));
      console.log('Created Transactions table');
    } else {
      console.log('Transactions table already exists');
    }

    console.log('DynamoDB setup completed successfully');
  } catch (error) {
    console.error('Error setting up DynamoDB:', error);
  }
}

createTables();