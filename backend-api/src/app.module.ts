import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { BaristaModule } from './modules/barista/barista.module';
import { CashModule } from './modules/cash/cash.module';
import { EventsModule } from './modules/events/events.module';
import { MenusModule } from './modules/menus/menus.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ShiftsModule } from './modules/shifts/shifts.module';
import { StockModule } from './modules/stock/stock.module';
import { SyncModule } from './modules/sync/sync.module';
import { TablesModule } from './modules/tables/tables.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    EventsModule,
    AuditModule,
    AuthModule,
    UsersModule,
    TablesModule,
    MenusModule,
    StockModule,
    OrdersModule,
    BaristaModule,
    CashModule,
    ShiftsModule,
    ReportsModule,
    SyncModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
