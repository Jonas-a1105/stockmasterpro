import { Module } from '@nestjs/common';
import { DebtsService } from './debts.service';
import { DebtsController } from './debts.controller';
import { PrismaService } from '../prisma/prisma.service';
import { ClientsModule } from '../clients/clients.module';
import { SuppliersModule } from '../suppliers/suppliers.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [ClientsModule, SuppliersModule, AuthModule],
  controllers: [DebtsController],
  providers: [DebtsService, PrismaService],
  exports: [DebtsService]
})
export class DebtsModule {}
