#!/bin/bash

# Debug test to see what's happening with transactions
BASE_URL="http://localhost:3000"

echo "🔍 Debug Test"
echo "============"

# Test a single transaction
echo "Testing single transaction..."
curl -s -X POST "$BASE_URL/payment/transaction" \
  -H "Content-Type: application/json" \
  -d '{
    "idempotentKey": "debug-001",
    "userId": "debug-user",
    "amount": "100.00",
    "type": "credit"
  }' | jq '.'

echo ""
echo "Checking balance..."
curl -s -X GET "$BASE_URL/payment/balance/debug-user" | jq '.'