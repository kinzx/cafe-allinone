import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { MidtransWebhookDto, QrisWebhookDto } from './dto/payment.dto';
import { OrdersService } from './orders.service';

@Controller('payments/webhook')
export class PaymentsWebhookController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('qris')
  @HttpCode(HttpStatus.OK)
  handleQrisWebhook(@Body() dto: QrisWebhookDto) {
    return this.ordersService.handleQrisWebhook(dto);
  }

  @Post('midtrans')
  @HttpCode(HttpStatus.OK)
  handleMidtransWebhook(@Body() dto: MidtransWebhookDto) {
    return this.ordersService.handleMidtransWebhook(dto);
  }
}
