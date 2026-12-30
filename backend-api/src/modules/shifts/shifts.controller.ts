import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import {
  AssignShiftDto,
  ClockInDto,
  ClockOutDto,
  CreateShiftDto,
  CreateShiftRequestDto,
  UpdateAttendanceQrConfigDto,
  UpdateShiftRequestStatusDto,
  UpdateShiftWindowDto,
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

  @Get('shifts/window')
  getShiftWindow(@Query('month') month?: string) {
    return this.shiftsService.getShiftWindow(month);
  }

  @Patch('shifts/window')
  @Roles('owner', 'manager')
  updateShiftWindow(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateShiftWindowDto,
  ) {
    return this.shiftsService.updateShiftWindow(user.id, dto);
  }

  @Get('shifts/monthly-summary')
  getMonthlySummary(@Query('month') month?: string) {
    return this.shiftsService.getMonthlyShiftSummary(month);
  }

  @Get('shifts/reminders')
  getUpcomingReminders() {
    return this.shiftReminderService.getUpcomingReminders();
  }

  @Get('shifts/my')
  listMyShifts(
    @CurrentUser() user: AuthenticatedUser,
    @Query('month') month?: string,
  ) {
    return this.shiftsService.listMyShifts(user.id, month);
  }

  @Get('shifts/requests')
  listShiftRequests(
    @CurrentUser() user: AuthenticatedUser,
    @Query('month') month?: string,
  ) {
    const isManager = user.role === 'owner' || user.role === 'manager';
    return this.shiftsService.listShiftRequests(user.id, isManager, month);
  }

  @Post('shifts/requests')
  createShiftRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateShiftRequestDto,
  ) {
    const isManager = user.role === 'owner' || user.role === 'manager';
    return this.shiftsService.createShiftRequest(user.id, dto, isManager);
  }

  @Patch('shifts/requests/:id/status')
  @Roles('owner', 'manager')
  updateShiftRequestStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateShiftRequestStatusDto,
  ) {
    return this.shiftsService.updateShiftRequestStatus(id, user.id, dto);
  }

  @Delete('shifts/requests/:id')
  deleteShiftRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const isManager = user.role === 'owner' || user.role === 'manager';
    return this.shiftsService.deleteShiftRequest(id, user.id, isManager);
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

  @Get('attendance')
  listAttendance(@Query('month') month?: string) {
    return this.shiftsService.listAttendance(month);
  }

  @Get('attendance/qr-config')
  @Roles('owner', 'manager')
  getAttendanceQrConfig() {
    return this.shiftsService.getAttendanceQrConfig();
  }

  @Patch('attendance/qr-config')
  @Roles('owner', 'manager')
  updateAttendanceQrConfig(@Body() dto: UpdateAttendanceQrConfigDto) {
    return this.shiftsService.updateAttendanceQrConfig(dto);
  }

  @Post('attendance/qr-config/regenerate')
  @Roles('owner', 'manager')
  regenerateAttendanceQrToken() {
    return this.shiftsService.regenerateAttendanceQrToken();
  }

  @Get('attendance/current')
  getCurrentAttendance(@CurrentUser() user: AuthenticatedUser) {
    return this.shiftsService.getCurrentAttendance(user.id);
  }

  @Post('attendance/clock-in')
  @HttpCode(HttpStatus.OK)
  clockIn(@CurrentUser() user: AuthenticatedUser, @Body() dto: ClockInDto) {
    const isManager = user.role === 'owner' || user.role === 'manager';
    return this.shiftsService.clockIn(user.id, dto, isManager);
  }

  @Post('attendance/clock-out')
  @HttpCode(HttpStatus.OK)
  clockOut(@CurrentUser() user: AuthenticatedUser, @Body() dto: ClockOutDto) {
    const isManager = user.role === 'owner' || user.role === 'manager';
    return this.shiftsService.clockOut(user.id, dto, isManager);
  }
}
