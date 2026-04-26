import {
  Controller,
  Get,
  Post,
  Body,
  Query,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Ventas')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener todas las ventas con paginación y filtros' })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('metodoPago') metodoPago?: string,
  ) {
    return this.salesService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      search,
      metodoPago,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva venta' })
  async create(@Body() createSaleDto: CreateSaleDto) {
    return this.salesService.create(createSaleDto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Obtener historial reciente de ventas' })
  async getHistory() {
    return this.salesService.getHistory();
  }
}
