import { Module } from '@nestjs/common';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';
import { MovementsModule } from '../movements/movements.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [MovementsModule, AuthModule],
  providers: [SalesService],
  controllers: [SalesController],
})
export class SalesModule {}
