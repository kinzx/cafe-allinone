import { Module } from '@nestjs/common';
import { CustomerOrdersController } from './customer-orders.controller';
import { OrdersService } from './orders.service';
import { PaymentsWebhookController } from './payments-webhook.controller';
import { PosOrdersController } from './pos-orders.controller';

@Module({
  controllers: [
    CustomerOrdersController,
    PosOrdersController,
    PaymentsWebhookController,
  ],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
