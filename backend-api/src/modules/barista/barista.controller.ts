import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { OrdersService } from '../orders/orders.service';
import { UpdateBaristaStatusDto } from './dto/update-barista-status.dto';

@Controller('barista')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner', 'manager', 'barista', 'kasir')
export class BaristaController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('queue')
  getQueue() {
    return this.ordersService.findBaristaQueue();
  }

  @Patch('orders/:orderId/status')
  updateStatus(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: UpdateBaristaStatusDto,
  ) {
    return this.ordersService.updateBaristaOrderStatus(orderId, dto.status);
  }
}
