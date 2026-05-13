import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { BatchesService } from './batches.service';
import { AuthGuard } from '../auth/auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('batches')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('batches')
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los lotes' })
  findAll() {
    return this.batchesService.findAll();
  }

  @Get('expiring')
  @ApiOperation({ summary: 'Listar lotes por vencer' })
  getExpiringSoon(@Query('days') days?: number) {
    return this.batchesService.getExpiringSoon(days ? Number(days) : 30);
  }

  @Get('product/:id')
  @ApiOperation({ summary: 'Listar lotes de un producto' })
  findByProduct(@Param('id') id: string) {
    return this.batchesService.findByProduct(+id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un lote por ID' })
  findOne(@Param('id') id: string) {
    return this.batchesService.findOne(+id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo lote' })
  create(@Body() data: any) {
    return this.batchesService.create(data);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un lote' })
  update(@Param('id') id: string, @Body() data: any) {
    return this.batchesService.update(+id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un lote' })
  remove(@Param('id') id: string) {
    return this.batchesService.remove(+id);
  }
}
