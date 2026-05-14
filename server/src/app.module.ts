import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { ShadowModeInterceptor } from './common/interceptors/shadow-mode.interceptor';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { CommonModule } from './common/common.module';
import { ClientsModule } from './clients/clients.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { SettingsModule } from './settings/settings.module';
import { SalesModule } from './sales/sales.module';
import { PurchasesModule } from './purchases/purchases.module';
import { MovementsModule } from './movements/movements.module';
import { ReportsModule } from './reports/reports.module';
import { AuditModule } from './audit/audit.module';
import { TraceabilityMiddleware } from './common/middleware/traceability.middleware';
import { ServeStaticModule } from '@nestjs/serve-static';
import { CashModule } from './cash/cash.module';
import * as path from 'path';
import { InventoryAuditModule } from './inventory-audit/inventory-audit.module';
import { ExpensesModule } from './expenses/expenses.module';
import { DebtsModule } from './debts/debts.module';
import { PayrollModule } from './payroll/payroll.module';
import { BatchesModule } from './batches/batches.module';
import { ReturnsModule } from './returns/returns.module';
import { DeliveriesModule } from './deliveries/deliveries.module';
import { PromotionsModule } from './promotions/promotions.module';
import { RecipesModule } from './recipes/recipes.module';
import { TreasuryModule } from './treasury/treasury.module';
import { NotificationsModule } from './notifications/notifications.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { CronModule } from './cron/cron.module';
import { BranchesModule } from './branches/branches.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: path.resolve(process.cwd(), '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    PrismaModule,
    AuthModule,
    ProductsModule,
    CommonModule,
    ClientsModule,
    SuppliersModule,
    SettingsModule,
    SalesModule,
    PurchasesModule,
    MovementsModule,
    ReportsModule,
    AuditModule,
    CashModule,
    InventoryAuditModule,
    ExpensesModule,
    DebtsModule,
    PayrollModule,
    BatchesModule,
    ReturnsModule,
    DeliveriesModule,
    PromotionsModule,
    RecipesModule,
    TreasuryModule,
    LoyaltyModule,
    CronModule,
    BranchesModule,
    WhatsappModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ShadowModeInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TraceabilityMiddleware).forRoutes('*');
  }
}
