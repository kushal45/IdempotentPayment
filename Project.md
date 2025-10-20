Task 1: Retrieve Current Balance Function
You are tasked with creating a function in TypeScript that retrieves the current balance for a
specified user from a DynamoDB table.
The function input will be as follows:
{
userId: '1'
}
Task 2: Transact Function
You are also required to create a function in TypeScript for processing transactions. The
transact function should:
- Handle credits & debits.
- Process the transaction in an idempotent way to prevent duplicate transactions.
- Make sure the user balance can't drop below 0.
- Make sure no race conditions can happen.
- Do not store any global or local state except in the DynamoDB table.
The function input will be as follows:
{
idempotentKey: '1',
userId: '1',
amount: '10',
type: 'credit'
}
Submission Guidelines:
Submit your solution as a GitHub repository or a ZIP file containing the code and any necessary
configuration files.

Evaluation Criteria:
Your solution will be evaluated based on the following criteria:
- Functionality: Do your functions fulfill the requirements outlined in each task?
- Code Quality: Is your code well-structured, readable, and maintainable?
- Error Handling: Have you implemented error handling?
- Idempotency: Does your transact function handle idempotent keys correctly to prevent
duplicate transactions?
- Race Conditions: Does your transact function handle race conditions correctly?
- Testability: Kindly provide test scripts or endpoints so we can verify the logic more effectively.