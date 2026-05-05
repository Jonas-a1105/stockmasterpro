import { Controller, Get, Query, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Auditoría')
@Controller('audit')
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener logs de auditoría del sistema' })
  async findAll(
    @Query('limit') limit?: string,
    @Query('entidad') entidad?: string,
    @Query('accion') accion?: string,
  ) {
    return this.prisma.audit_log.findMany({
      where: {
        entidad: entidad || undefined,
        accion: accion || undefined,
      },
      orderBy: { id: 'desc' },
      take: limit ? parseInt(limit) : 50,
    });
  }
}
