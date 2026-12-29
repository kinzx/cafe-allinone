import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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
import { CashService } from './cash.service';
import {
  CloseCashSessionDto,
  CreateExpenseDto,
  OpenCashSessionDto,
} from './dto/cash.dto';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class CashController {
  constructor(private readonly cashService: CashService) {}

  @Get('pos/cash-sessions/current')
  @Roles('owner', 'manager', 'kasir', 'barista')
  getCurrent(@CurrentUser() user: AuthenticatedUser) {
    return this.cashService.getCurrentOpenSession(user.id);
  }

  @Post('pos/cash-sessions/open')
  @Roles('owner', 'manager', 'kasir', 'barista')
  open(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: OpenCashSessionDto,
  ) {
    return this.cashService.openSession(user.id, dto);
  }

  @Post('pos/cash-sessions/:id/close')
  @HttpCode(HttpStatus.OK)
  @Roles('owner', 'manager', 'kasir', 'barista')
  close(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CloseCashSessionDto,
  ) {
    return this.cashService.closeSession(id, dto);
  }

  @Get('expenses')
  @Roles('owner', 'manager', 'kasir', 'barista')
  listExpenses() {
    return this.cashService.listExpenses();
  }

  @Post('expenses')
  @Roles('owner', 'manager', 'kasir', 'barista')
  createExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateExpenseDto,
  ) {
    return this.cashService.createExpense(user.id, dto);
  }
}
