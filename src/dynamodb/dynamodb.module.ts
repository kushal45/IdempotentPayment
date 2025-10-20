import { Module, Global } from '@nestjs/common';
import { DynamodbService } from './dynamodb.service';

@Global()
@Module({
  providers: [DynamodbService],
  exports: [DynamodbService],
})
export class DynamodbModule {}