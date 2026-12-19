import { Controller, Get, Param } from '@nestjs/common';
import { TablesService } from './tables.service';

@Controller('m')
export class CustomerMenuController {
  constructor(private readonly tablesService: TablesService) {}

  @Get(':token')
  getMenuByTableToken(@Param('token') token: string) {
    return this.tablesService.getCustomerTableAndMenu(token);
  }
}
