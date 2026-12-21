import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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
import {
  AssignShiftDto,
  ClockInDto,
  ClockOutDto,
  CreateShiftDto,
} from './dto/shift.dto';
import { ShiftReminderService } from './shift-reminder.service';
import { ShiftsService } from './shifts.service';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ShiftsController {
  constructor(
    private readonly shiftsService: ShiftsService,
    private readonly shiftReminderService: ShiftReminderService,
  ) {}

  @Get('shifts/reminders')
  getUpcomingReminders() {
    return this.shiftReminderService.getUpcomingReminders();
  }

  @Get('shifts')
  listShifts(@Query('month') month?: string) {
    return this.shiftsService.listShifts(month);
  }

  @Post('shifts')
  @Roles('owner', 'manager')
  createShift(@Body() dto: CreateShiftDto) {
    return this.shiftsService.createShift(dto);
  }

  @Post('shifts/:id/assign')
  @Roles('owner', 'manager')
  assignUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignShiftDto,
  ) {
    return this.shiftsService.assignUser(id, dto);
  }

  @Post('attendance/clock-in')
  @HttpCode(HttpStatus.OK)
  clockIn(@CurrentUser() user: AuthenticatedUser, @Body() dto: ClockInDto) {
    return this.shiftsService.clockIn(user.id, dto);
  }

  @Post('attendance/clock-out')
  @HttpCode(HttpStatus.OK)
  clockOut(@CurrentUser() user: AuthenticatedUser, @Body() dto: ClockOutDto) {
    return this.shiftsService.clockOut(user.id, dto);
  }
}
