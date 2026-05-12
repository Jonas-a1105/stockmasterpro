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
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { AuthGuard } from '../auth/auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Clientes')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @ApiOperation({
    summary: 'Obtener todos los clientes con opción de búsqueda',
  })
  async findAll(@Query('search') search?: string) {
    return this.clientsService.findAll(search);
  }

  @Get('debtors/report')
  @ApiOperation({ summary: 'Obtener listado de deudores para reporte' })
  async getDebtorsReport() {
    return this.clientsService.getDebtorsReport();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalles de un cliente por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo cliente' })
  async create(@Body() createClientDto: CreateClientDto) {
    return this.clientsService.create(createClientDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar información de un cliente' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateClientDto: UpdateClientDto,
  ) {
    return this.clientsService.update(id, updateClientDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un cliente' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.remove(id);
  }

  @Get(':id/transactions')
  @ApiOperation({ summary: 'Obtener historial de transacciones de un cliente' })
  async getTransactions(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.getTransactions(id);
  }

  @Post(':id/payments')
  @ApiOperation({
    summary: 'Registrar un pago de un cliente (Cuenta por cobrar)',
  })
  async createPayment(
    @GetUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() createPaymentDto: CreatePaymentDto,
  ) {
    return this.clientsService.createPayment(id, createPaymentDto, userId);
  }
}
