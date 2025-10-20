import { Module } from '@nestjs/common';
import { PaymentModule } from './payment/payment.module';
import { DynamodbModule } from './dynamodb/dynamodb.module';

@Module({
  imports: [DynamodbModule, PaymentModule],
})
export class AppModule {}