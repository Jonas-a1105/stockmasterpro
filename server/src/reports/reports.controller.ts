import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReportsService } from './reports.service';

@ApiTags('Reportes y Estadísticas')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener reporte completo del dashboard' })
  async getReports() {
    return this.reportsService.getFullDashboardReport();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas globales rápidas' })
  async getGlobalStats() {
    return this.reportsService.getGlobalStats();
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Obtener reporte detallado para el dashboard' })
  async getDashboardReport() {
    return this.reportsService.getFullDashboardReport();
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Ranking de vendedores por período' })
  async getLeaderboard(@Query('period') period: string = 'month') {
    return this.reportsService.getLeaderboard(period);
  }

  @Get('movements')
  @ApiOperation({ summary: 'Obtener historial de movimientos (Kardex)' })
  async getMovements() {
    return this.reportsService.getMovements();
  }

  @Get('movements/:id')
  @ApiOperation({ summary: 'Obtener movimientos de un producto específico' })
  async getProductMovements(@Param('id', ParseIntPipe) id: number) {
    return this.reportsService.getProductMovements(id);
  }

  @Get('time-machine/:date')
  @ApiOperation({ summary: 'Obtener inventario histórico (Time Machine)' })
  async getInventoryAtDate(@Param('date') date: string) {
    return this.reportsService.getInventoryAtDate(date);
  }

  @Get('predictive')
  @ApiOperation({ summary: 'Análisis predictivo de inventario y detección de anomalías' })
  async getPredictiveAnalytics() {
    return this.reportsService.getPredictiveAnalytics();
  }
}
