import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { AuthGuard } from '../auth/auth.guard';

@ApiTags('Auditoría')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener logs de auditoría del sistema' })
  async findAll(@Query('limit') limit?: number) {
    return this.auditService.getLogs(limit ? Number(limit) : 50);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas globales de auditoría' })
  async getStats() {
    return this.auditService.getGlobalStats();
  }

  @Get('snapshot')
  @ApiOperation({ summary: 'Reconstruir inventario a una fecha (Time Machine)' })
  async getSnapshot(@Query('date') date: string) {
    return this.auditService.getInventorySnapshot(new Date(date));
  }
}
