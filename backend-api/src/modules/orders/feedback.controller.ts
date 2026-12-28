import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { FeedbackService } from './feedback.service';

@Controller('feedback')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner', 'manager')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get()
  listAll(@Query('limit') limit?: string) {
    const parsed = limit ? Number.parseInt(limit, 10) : 100;
    return this.feedbackService.listAll(Number.isNaN(parsed) ? 100 : parsed);
  }
}
