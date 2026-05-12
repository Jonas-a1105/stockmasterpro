import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import { AuthGuard } from '../auth/auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Compras')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  @ApiOperation({
    summary: 'Obtener todas las compras realizadas a proveedores',
  })
  async findAll() {
    return this.purchasesService.findAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar una nueva compra y actualizar inventario',
  })
  async create(
    @GetUser('id') userId: number,
    @Body() createPurchaseDto: CreatePurchaseDto,
  ) {
    return this.purchasesService.create(createPurchaseDto, userId);
  }

  @Get('supplier/:id')
  @ApiOperation({ summary: 'Obtener historial de compras de un proveedor' })
  async findBySupplier(@Param('id', ParseIntPipe) id: number) {
    return this.purchasesService.findBySupplier(id);
  }
}
