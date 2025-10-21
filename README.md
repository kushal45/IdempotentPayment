# Idempotent Payment System

A simple NestJS-based payment system that handles idempotent transactions with DynamoDB, focusing on preventing race conditions and duplicate transactions.

## Features

- **Balance Retrieval**: Get current balance for any user
- **Idempotent Transactions**: Process credits and debits with idempotency keys
- **Race Condition Handling**: Uses optimistic locking to prevent concurrent update issues
- **Balance Validation**: Prevents negative balances
- **Simple Architecture**: Clean, maintainable code without complex patterns

## Architecture

```
├── src/
│   ├── dynamodb/          # DynamoDB connection and service
│   ├── payment/           # Core business logic
│   │   ├── dto/           # Data transfer objects
│   │   ├── payment.controller.ts
│   │   ├── payment.service.ts
│   │   └── payment.module.ts
│   ├── app.module.ts
│   └── main.ts
├── scripts/
│   └── setup-dynamodb.js  # DynamoDB table creation
├── test/
│   └── api-test.sh
│   └── race-condition-improved.sh
│   └── debug-test.sh
└── docker-compose.yml     # Local DynamoDB setup
```

## Prerequisites

- Node.js (v18+ recommended)
- Docker and Docker Compose
- jq (for testing scripts)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Start DynamoDB Local

```bash
docker-compose up -d
```

This will start:
- DynamoDB Local on `http://localhost:8000`
- DynamoDB Admin UI on `http://localhost:8001`

### 3. Create DynamoDB Tables

```bash
npm run dynamodb:setup
```

### 4. Start the Application

```bash
npm run start:dev
```

The application will be available at `http://localhost:3000`

## API Endpoints

### Get Balance
```http
GET /payment/balance/{userId}
```

**Example:**
```bash
curl -X GET "http://localhost:3000/payment/balance/user1"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "balance": 100.50
  }
}
```

### Process Transaction
```http
POST /payment/transaction
```

**Request Body:**
```json
{
  "idempotentKey": "unique-key-123",
  "userId": "user1",
  "amount": "50.25",
  "type": "credit"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "newBalance": 150.75,
    "transactionId": "uuid-generated-id"
  }
}
```

### Health Check
```http
GET /payment/health
```

## Key Features Implemented

### Task 1: Balance Retrieval 
- Retrieves current balance for a specified user from DynamoDB
- Returns 0 for non-existent users
- Proper error handling

### Task 2: Idempotent Transactions
- **Idempotency**: Uses idempotent keys to prevent duplicate transactions
- **Race Conditions**: Implements optimistic locking with version numbers
- **Balance Validation**: Prevents negative balances
- **Transaction Types**: Supports both credit and debit operations
- **Retry Logic**: Handles concurrent updates with exponential backoff
- **No Global State**: All state stored in DynamoDB tables

## Database Schema

### Users Table
```
userId (String, Hash Key)
balance (Number)
version (Number) - for optimistic locking
```

### Transactions Table
```
idempotentKey (String, Hash Key)
userId (String)
amount (Number)
type (String) - 'credit' or 'debit'
status (String) - 'processing', 'completed', 'failed'
timestamp (String)
transactionId (String)
```

## Testing

### Automated Testing
Run the complete test suite:
```bash
./test/api-test.sh
```

### Manual Testing

1. **Test Balance Retrieval:**
```bash
curl -X GET "http://localhost:3000/payment/balance/user1"
```

2. **Test Credit Transaction:**
```bash
curl -X POST "http://localhost:3000/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-001",
    "userId": "user1",
    "amount": "100.00",
    "type": "credit"
  }'
```

3. **Test Debit Transaction:**
```bash
curl -X POST "http://localhost:3000/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-002",
    "userId": "user1",
    "amount": "30.00",
    "type": "debit"
  }'
```

4. **Test Idempotency (repeat same transaction):**
```bash
curl -X POST "http://localhost:3000/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-001",
    "userId": "user1",
    "amount": "100.00",
    "type": "credit"
  }'
```

## Race Condition Prevention

The system prevents race conditions using:

1. **Optimistic Locking**: Each user record has a version number that must match during updates
2. **Conditional Writes**: DynamoDB conditional expressions prevent conflicting updates
3. **Retry Logic**: Failed operations due to version conflicts are retried with exponential backoff
4. **Transaction Status Tracking**: Transaction states prevent duplicate processing

## Error Handling

- **Insufficient Balance**: Returns 400 Bad Request
- **Duplicate Transaction**: Returns 409 Conflict (for processing transactions)
- **Invalid Data**: Returns 400 Bad Request with validation errors
- **Race Conditions**: Automatic retry with exponential backoff
- **System Errors**: Returns 500 Internal Server Error

## Monitoring

- Health check endpoint: `GET /payment/health`
- DynamoDB Admin UI: `http://localhost:8001`
- Application logs show transaction processing details

## Development Commands

```bash
# Start development server
npm run start:dev

# Build for production
npm run build

# Run tests
npm test

# Setup DynamoDB tables
npm run dynamodb:setup
```

## Production Considerations

For production deployment, consider:

1. **Environment Configuration**: Use proper AWS credentials and regions
2. **Monitoring**: Add CloudWatch metrics and alarms
3. **Scaling**: Configure DynamoDB auto-scaling
4. **Security**: Implement proper authentication and authorization
5. **Logging**: Enhanced structured logging
6. **Backup**: Enable DynamoDB point-in-time recovery

## License

This is a prototype implementation for evaluation purposes.