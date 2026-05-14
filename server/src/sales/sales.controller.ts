import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { GetSalesDto } from './dto/get-sales.dto';
import { AuthGuard } from '../auth/auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Ventas')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({
    summary: 'Obtener todas las ventas con paginación y filtros',
  })
  async findAll(@Query() query: GetSalesDto) {
    return this.salesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva venta' })
  async create(
    @GetUser('id') userId: number,
    @Body() createSaleDto: CreateSaleDto,
  ) {
    return this.salesService.create(createSaleDto, userId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Obtener historial reciente de ventas' })
  async getHistory() {
    return this.salesService.getHistory();
  }

  @Post('recommendations')
  @ApiOperation({ summary: 'Obtener sugerencias de productos basadas en co-compras' })
  async getRecommendations(@Body() body: { productIds: number[] }) {
    return this.salesService.getRecommendations(body.productIds || []);
  }

  @Post(':id/validate-shadow')
  @ApiOperation({ summary: 'Validar una venta registrada en modo shadow' })
  async validateShadowSale(@Param('id') id: string, @GetUser('id') userId: number) {
    return this.salesService.validateShadowSale(+id, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una venta pendiente' })
  async remove(@Param('id') id: string) {
    return this.salesService.removePendingSale(+id);
  }
}
