import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CommonService {
  constructor(private readonly prisma: PrismaService) {}

  async logAudit(
    userId: number | null,
    action: string,
    entity: string,
    details: any,
    tx?: any, // Cliente de transacción opcional
  ) {
    try {
      const client = tx || this.prisma;
      await client.audit_log.create({
        data: {
          userId,
          accion: action,
          entidad: entity,
          detalles: JSON.stringify(details),
          fecha: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('❌ Audit Log Error:', error);
    }
  }

  async getCurrentExchangeRate(): Promise<number> {
    const settings = await this.prisma.settings.findUnique({
      where: { id: 1 },
    });
    if (!settings) return 1;
    return settings.exchangeRateMode === 'auto'
      ? Number(settings.automaticExchangeRate)
      : Number(settings.manualExchangeRate);
  }
}
