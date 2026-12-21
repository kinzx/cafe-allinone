import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { BaristaHandoverService } from './barista-handover.service';
import { BaristaController } from './barista.controller';

@Module({
  imports: [OrdersModule],
  controllers: [BaristaController],
  providers: [BaristaHandoverService],
})
export class BaristaModule {}
