import {
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MidtransWebhookDto, QrisWebhookDto } from './dto/payment.dto';
import { MidtransService } from './midtrans.service';
import { OrdersService } from './orders.service';

@Controller('payments/webhook')
export class PaymentsWebhookController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly configService: ConfigService,
    private readonly midtransService: MidtransService,
  ) {}

  @Post('qris')
  @HttpCode(HttpStatus.OK)
  handleQrisWebhook(@Body() dto: QrisWebhookDto) {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    if (isProd || this.midtransService.isConfigured()) {
      throw new ForbiddenException(
        'Webhook simulasi dinonaktifkan; gunakan /v1/payments/webhook/midtrans',
      );
    }
    return this.ordersService.handleQrisWebhook(dto);
  }

  @Post('midtrans')
  @HttpCode(HttpStatus.OK)
  handleMidtransWebhook(@Body() dto: MidtransWebhookDto) {
    return this.ordersService.handleMidtransWebhook(dto);
  }
}
