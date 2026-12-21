import { Module } from '@nestjs/common';
import { StockModule } from '../stock/stock.module';
import { CustomerOrdersController } from './customer-orders.controller';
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
  ],
  providers: [OrdersService, MidtransService, OrderTimeoutService],
  exports: [OrdersService, MidtransService, OrderTimeoutService],
})
export class OrdersModule {}
