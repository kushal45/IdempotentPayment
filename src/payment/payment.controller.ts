import { Controller, Get, Post, Body, Param, HttpException, HttpStatus } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { TransactionDto } from './dto/payment.dto';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * GET /payment/balance/:userId
   * Retrieves the current balance for a user
   */
  @Get('balance/:userId')
  async getBalance(@Param('userId') userId: string) {
    try {
      const result = await this.paymentService.getCurrentBalance(userId);
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * POST /payment/transaction
   * Processes a transaction (credit or debit)
   */
  @Post('transaction')
  async processTransaction(@Body() transactionDto: TransactionDto) {
    try {
      const result = await this.paymentService.processTransaction(transactionDto);
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      const status = error.name === 'ConflictException' ? HttpStatus.CONFLICT
                   : error.name === 'BadRequestException' ? HttpStatus.BAD_REQUEST
                   : HttpStatus.INTERNAL_SERVER_ERROR;

      throw new HttpException(
        {
          success: false,
          error: error.message,
        },
        status,
      );
    }
  }

  /**
   * GET /payment/health
   * Health check endpoint
   */
  @Get('health')
  health() {
    return {
      success: true,
      message: 'Payment service is running',
      timestamp: new Date().toISOString(),
    };
  }
}