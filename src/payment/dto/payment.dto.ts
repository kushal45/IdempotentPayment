import { IsString, IsNotEmpty, IsIn, Matches } from 'class-validator';

export class TransactionDto {
  @IsString()
  @IsNotEmpty()
  idempotentKey: string;

  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, { message: 'amount must be a valid positive decimal number' })
  amount: string;

  @IsString()
  @IsIn(['credit', 'debit'])
  type: 'credit' | 'debit';
}

export class GetBalanceDto {
  @IsString()
  @IsNotEmpty()
  userId: string;
}