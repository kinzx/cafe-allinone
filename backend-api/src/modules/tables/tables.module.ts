import { Module } from '@nestjs/common';
import { MenusModule } from '../menus/menus.module';
import { CustomerMenuController } from './customer-menu.controller';
import { TablesController } from './tables.controller';
import { TablesService } from './tables.service';

@Module({
  imports: [MenusModule],
  controllers: [TablesController, CustomerMenuController],
  providers: [TablesService],
  exports: [TablesService],
})
export class TablesModule {}
