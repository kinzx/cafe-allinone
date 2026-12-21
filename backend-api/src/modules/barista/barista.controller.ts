import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { OrdersService } from '../orders/orders.service';
import {
  BaristaHandoverService,
  CreateHandoverDto,
} from './barista-handover.service';
import { UpdateBaristaStatusDto } from './dto/update-barista-status.dto';

@Controller('barista')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner', 'manager', 'barista', 'kasir')
export class BaristaController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly handoverService: BaristaHandoverService,
  ) {}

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

  @Get('handovers')
  listHandovers(@Query('limit') limit?: string) {
    const parsed = limit ? Number.parseInt(limit, 10) : 20;
    return this.handoverService.listRecent(Number.isNaN(parsed) ? 20 : parsed);
  }

  @Post('handovers')
  createHandover(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateHandoverDto,
  ) {
    return this.handoverService.create(user.id, dto);
  }
}
