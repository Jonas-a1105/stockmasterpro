import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';

@ApiTags('Auditoría')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener logs de auditoría del sistema' })
  async getAuditLogs() {
    return this.reportsService.getAuditLogs();
  }

  @Get('snapshot')
  @ApiOperation({ summary: 'Obtener snapshot de inventario histórico' })
  async getInventorySnapshot(@Query('date') date: string) {
    return this.reportsService.getInventoryAtDate(date);
  }
}
