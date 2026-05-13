import { Controller, Get, Post, Body, Query, Param, UseGuards } from '@nestjs/common';
import { DebtsService } from './debts.service';
import { AuthGuard } from '../auth/auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { CreatePaymentDto } from '../clients/dto/create-payment.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Deudas')
@ApiBearerAuth()
@Controller('api/debts')
@UseGuards(AuthGuard)
export class DebtsController {
  constructor(private readonly debtsService: DebtsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas globales de deudas' })
  getStats() {
    return this.debtsService.getDashboardStats();
  }

  @Get('activity')
  @ApiOperation({ summary: 'Obtener actividad reciente de cobros y pagos' })
  getActivity(@Query('limit') limit: string) {
    return this.debtsService.getRecentActivity(limit ? parseInt(limit) : 10);
  }

  @Get('client/:id/statement')
  @ApiOperation({ summary: 'Obtener estado de cuenta detallado de un cliente' })
  getClientStatement(@Param('id') id: string) {
    return this.debtsService.getClientStatement(parseInt(id));
  }

  @Get('supplier/:id/statement')
  @ApiOperation({ summary: 'Obtener estado de cuenta detallado de un proveedor' })
  getSupplierStatement(@Param('id') id: string) {
    return this.debtsService.getSupplierStatement(parseInt(id));
  }

  @Post('client/:id/payment')
  @ApiOperation({ summary: 'Registrar un abono de cliente' })
  addClientPayment(
    @GetUser('id') userId: number,
    @Param('id') id: string,
    @Body() dto: CreatePaymentDto
  ) {
    return this.debtsService.addClientPayment(parseInt(id), dto, userId);
  }

  @Post('supplier/:id/payment')
  @ApiOperation({ summary: 'Registrar un pago a proveedor' })
  addSupplierPayment(
    @GetUser('id') userId: number,
    @Param('id') id: string,
    @Body() dto: CreatePaymentDto
  ) {
    return this.debtsService.addSupplierPayment(parseInt(id), dto, userId);
  }
}
