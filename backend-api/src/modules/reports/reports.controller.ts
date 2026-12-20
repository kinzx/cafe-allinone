import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner', 'manager')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('daily')
  getDaily(@Query('date') date?: string) {
    return this.reportsService.getDailyReport(date);
  }

  @Get('shift/:shiftId')
  getShift(@Param('shiftId', ParseUUIDPipe) shiftId: string) {
    return this.reportsService.getShiftReport(shiftId);
  }
}
