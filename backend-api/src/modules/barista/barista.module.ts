import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { BaristaController } from './barista.controller';

@Module({
  imports: [OrdersModule],
  controllers: [BaristaController],
})
export class BaristaModule {}
