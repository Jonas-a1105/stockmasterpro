import { Module } from '@nestjs/common';
import { InventoryAuditService } from './inventory-audit.service';
import { InventoryAuditController } from './inventory-audit.controller';

import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [InventoryAuditController],
  providers: [InventoryAuditService],
})
export class InventoryAuditModule {}
