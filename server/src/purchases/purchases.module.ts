import { Module } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { PurchasesController } from './purchases.controller';
import { AuthModule } from '../auth/auth.module';
import { MovementsModule } from '../movements/movements.module';

@Module({
  imports: [MovementsModule, AuthModule],
  providers: [PurchasesService],
  controllers: [PurchasesController],
})
export class PurchasesModule {}
