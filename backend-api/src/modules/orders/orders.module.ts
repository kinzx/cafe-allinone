import { Module } from '@nestjs/common';
import { StockModule } from '../stock/stock.module';
import { CustomerOrdersController } from './customer-orders.controller';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';
import { MidtransService } from './midtrans.service';
import { OrderTimeoutService } from './order-timeout.service';
import { OrdersService } from './orders.service';
import { PaymentsWebhookController } from './payments-webhook.controller';
import { PosOrdersController } from './pos-orders.controller';

@Module({
  imports: [StockModule],
  controllers: [
    CustomerOrdersController,
    PosOrdersController,
    PaymentsWebhookController,
    FeedbackController,
  ],
  providers: [
    OrdersService,
    MidtransService,
    OrderTimeoutService,
    FeedbackService,
  ],
  exports: [OrdersService, MidtransService, OrderTimeoutService],
})
export class OrdersModule {}
