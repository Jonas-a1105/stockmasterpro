import { Module } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';
import { AuditController } from './audit.controller';
import { MovementsModule } from '../movements/movements.module';

@Module({
  imports: [MovementsModule],
  providers: [ReportsService],
  controllers: [ReportsController, AuditController],
})
export class ReportsModule {}
