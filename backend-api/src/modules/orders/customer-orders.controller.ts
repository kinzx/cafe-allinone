import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('m/:token/orders')
export class CustomerOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(@Param('token') token: string, @Body() dto: CreateOrderDto) {
    return this.ordersService.createQrOrder(token, dto);
  }

  @Get()
  listActive(@Param('token') token: string) {
    return this.ordersService.listActiveQrOrders(token);
  }

  @Get(':orderId')
  findOne(
    @Param('token') token: string,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.ordersService.getQrOrderStatus(token, orderId);
  }

  @Post(':orderId/pay')
  pay(
    @Param('token') token: string,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.ordersService.initiateQrisPayment(token, orderId);
  }

  @Delete(':orderId/cancel')
  cancel(
    @Param('token') token: string,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.ordersService.cancelQrOrder(token, orderId);
  }
}
