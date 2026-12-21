import { Module } from '@nestjs/common';
import { ShiftReminderService } from './shift-reminder.service';
import { ShiftsController } from './shifts.controller';
import { ShiftsService } from './shifts.service';

@Module({
  controllers: [ShiftsController],
  providers: [ShiftsService, ShiftReminderService],
  exports: [ShiftsService, ShiftReminderService],
})
export class ShiftsModule {}
