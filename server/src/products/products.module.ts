import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { MovementsModule } from '../movements/movements.module';

@Module({
  imports: [HttpModule, MovementsModule],
  providers: [ProductsService],
  controllers: [ProductsController],
})
export class ProductsModule {}
