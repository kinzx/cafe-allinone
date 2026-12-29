import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreatePosOrderDto } from './dto/create-order.dto';
import { ConfirmPaymentDto } from './dto/payment.dto';
import { OrdersService } from './orders.service';

@Controller('pos/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner', 'manager', 'kasir', 'barista')
export class PosOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(
    @Body() dto: CreatePosOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.createPosOrder(dto, user.id);
  }

  @Get('pending-payment')
  findPendingPayment() {
    return this.ordersService.findPendingPaymentOrders();
  }

  @Patch(':orderId/confirm-payment')
  confirmPayment(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: ConfirmPaymentDto,
  ) {
    return this.ordersService.confirmCashierPayment(orderId, dto);
  }

  @Patch(':orderId/void')
  voidOrder(@Param('orderId', ParseUUIDPipe) orderId: string) {
    return this.ordersService.voidOrder(orderId);
  }
}
