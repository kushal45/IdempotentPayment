#!/bin/bash

# Test script for the Idempotent Payment System
BASE_URL="http://localhost:3000"

echo "🚀 Testing Idempotent Payment System"
echo "===================================="

# Test 1: Health Check
echo "1. Testing health endpoint..."
curl -s -X GET "$BASE_URL/payment/health" | jq '.'
echo ""

# Test 2: Get balance for new user (should return 0)
echo "2. Testing balance retrieval for new user..."
curl -s -X GET "$BASE_URL/payment/balance/user1" | jq '.'
echo ""

# Test 3: Credit transaction
echo "3. Testing credit transaction..."
curl -s -X POST "$BASE_URL/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-001",
    "userId": "user1",
    "amount": "100.50",
    "type": "credit"
  }' | jq '.'
echo ""

# Test 4: Check balance after credit
echo "4. Checking balance after credit..."
curl -s -X GET "$BASE_URL/payment/balance/user1" | jq '.'
echo ""

# Test 5: Debit transaction
echo "5. Testing debit transaction..."
curl -s -X POST "$BASE_URL/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-002",
    "userId": "user1",
    "amount": "30.25",
    "type": "debit"
  }' | jq '.'
echo ""

# Test 6: Check balance after debit
echo "6. Checking balance after debit..."
curl -s -X GET "$BASE_URL/payment/balance/user1" | jq '.'
echo ""

# Test 7: Test idempotency - repeat the same transaction
echo "7. Testing idempotency (repeating transaction txn-001)..."
curl -s -X POST "$BASE_URL/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-001",
    "userId": "user1",
    "amount": "100.50",
    "type": "credit"
  }' | jq '.'
echo ""

# Test 8: Test insufficient balance
echo "8. Testing insufficient balance (debit more than available)..."
curl -s -X POST "$BASE_URL/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-003",
    "userId": "user1",
    "amount": "1000.00",
    "type": "debit"
  }' | jq '.'
echo ""

# Test 9: Test invalid transaction type
echo "9. Testing invalid transaction type..."
curl -s -X POST "$BASE_URL/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "txn-004",
    "userId": "user1",
    "amount": "50.00",
    "type": "invalid"
  }' | jq '.'
echo ""

# Test 10: Final balance check
echo "10. Final balance check..."
curl -s -X GET "$BASE_URL/payment/balance/user1" | jq '.'
echo ""

echo "✅ Test completed!"
echo ""
echo "Expected final balance should be: 70.25 (100.50 credit - 30.25 debit)"