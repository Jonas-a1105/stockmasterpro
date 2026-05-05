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
import { GetSalesDto } from './dto/get-sales.dto';

@ApiTags('Ventas')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener todas las ventas con paginación y filtros' })
  async findAll(@Query() query: GetSalesDto) {
    return this.salesService.findAll(query);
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
