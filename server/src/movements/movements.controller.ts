import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { MovementsService } from './movements.service';

@ApiTags('Movimientos (Kardex)')
@Controller('movements')
export class MovementsController {
  constructor(private readonly movementsService: MovementsService) {}

  @Get()
  @ApiOperation({
    summary: 'Obtener historial completo de movimientos de inventario',
  })
  async findAll() {
    return this.movementsService.findAll();
  }

  @Get('product/:id')
  @ApiOperation({
    summary: 'Obtener el Kardex (historial) de un producto específico',
  })
  async findByProduct(@Param('id', ParseIntPipe) id: number) {
    return this.movementsService.findByProduct(id);
  }
}
