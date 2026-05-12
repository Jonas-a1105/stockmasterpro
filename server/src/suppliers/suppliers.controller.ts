import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { AuthGuard } from '../auth/auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Proveedores')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @ApiOperation({
    summary: 'Obtener todos los proveedores con opción de búsqueda',
  })
  async findAll(@Query('search') search?: string) {
    return this.suppliersService.findAll(search);
  }

  @Get('debtors/report')
  @ApiOperation({ summary: 'Obtener listado de deudas para reporte' })
  async getDebtReport() {
    return this.suppliersService.getDebtReport();
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo proveedor' })
  async create(@Body() createSupplierDto: CreateSupplierDto) {
    return this.suppliersService.create(createSupplierDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalles de un proveedor por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.suppliersService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar información de un proveedor' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSupplierDto: UpdateSupplierDto,
  ) {
    return this.suppliersService.update(id, updateSupplierDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un proveedor' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.suppliersService.remove(id);
  }

  @Get(':id/transactions')
  @ApiOperation({
    summary: 'Obtener historial de transacciones de un proveedor',
  })
  async getTransactions(@Param('id', ParseIntPipe) id: number) {
    return this.suppliersService.getTransactions(id);
  }

  @Post(':id/payments')
  @ApiOperation({
    summary: 'Registrar un pago a un proveedor (Cuenta por pagar)',
  })
  async createPayment(
    @GetUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() createPaymentDto: CreatePaymentDto,
  ) {
    return this.suppliersService.createPayment(id, createPaymentDto, userId);
  }
}
