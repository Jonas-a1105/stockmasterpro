import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { Decimal } from 'decimal.js';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly common: CommonService,
    private readonly http: HttpService,
  ) {}

  async getSettings() {
    let settings = await this.prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings) {
      settings = await this.prisma.settings.create({
        data: {
          id: 1,
          exchangeRateMode: 'manual',
          manualExchangeRate: 36.5,
          automaticExchangeRate: 36.5,
          taxRate: 16.0,
          notificationsEnabled: 1,
          lastUpdated: new Date().toISOString(),
        },
      });
    }
    return settings;
  }

  async update(dto: UpdateSettingsDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.settings.update({
        where: { id: 1 },
        data: {
          ...dto,
          notificationsEnabled:
            dto.notificationsEnabled !== undefined
              ? dto.notificationsEnabled
                ? 1
                : 0
              : undefined,
          lastUpdated: new Date().toISOString(),
        },
      });

      let rateToApply: number | null = null;
      if (
        dto.exchangeRateMode === 'manual' &&
        dto.manualExchangeRate !== undefined
      ) {
        rateToApply = dto.manualExchangeRate;
      } else if (
        dto.exchangeRateMode === 'auto' ||
        (updated.exchangeRateMode === 'auto' &&
          dto.exchangeRateMode === undefined)
      ) {
        rateToApply = updated.automaticExchangeRate;
      }

      if (rateToApply !== null) {
        // Registrar en historial
        await tx.exchange_history.create({
          data: {
            rate: rateToApply,
            fecha: new Date().toISOString(),
          },
        });

        // Actualizar todos los precios VES de los productos de forma masiva (Optimización Senior)
        await tx.$executeRaw`UPDATE products SET precioVES = precio * ${rateToApply}`;
      }

      await this.common.logAudit(
        null,
        'ACTUALIZACIÓN',
        'CONFIGURACIÓN',
        dto,
        tx,
      );
      return updated;
    });
  }

  @Cron(CronExpression.EVERY_HOUR)
  async syncExchangeRate() {
    try {
      const settings = await this.getSettings();
      if (settings.exchangeRateMode !== 'auto') return null;

      const response = await firstValueFrom(
        this.http.get('https://ve.dolarapi.com/v1/dolares/oficial'),
      );

      const rate = Number(response.data?.promedio || response.data?.venta);
      if (rate && !isNaN(rate)) {
        await this.prisma.settings.update({
          where: { id: 1 },
          data: {
            automaticExchangeRate: rate,
            lastUpdated: new Date().toISOString(),
          },
        });

        await this.update({ exchangeRateMode: 'auto' });
        return rate;
      }
    } catch (error) {
      this.logger.error('Error sincronizando tasa de cambio:', error.message);
    }
    return null;
  }

  async getHistory() {
    return this.prisma.exchange_history.findMany({
      orderBy: { id: 'desc' },
      take: 30,
    });
  }

  /**
   * Performs a system-wide warm-up to ensure Prisma and SQLite are ready.
   * Reduces latency (cold starts) on the first user operations.
   */
  async warmup() {
    this.logger.log('🔥 Inciando pre-calentamiento del sistema...');
    const start = Date.now();

    try {
      // 1. Wake up Prisma and DB Connection with a raw ping
      await this.prisma.$queryRaw`SELECT 1`;

      // 2. Warm up primary data counts to hit indices and cache
      await Promise.all([
        this.prisma.settings.findFirst(),
        this.prisma.products.count(),
        this.prisma.sales.count(),
      ]);

      const duration = Date.now() - start;
      this.logger.log(`✅ Sistema pre-calentado con éxito en ${duration}ms`);
      return { status: 'ready', duration };
    } catch (error) {
      this.logger.error(
        '❌ Error durante el pre-calentamiento:',
        error.message,
      );
      return { status: 'error', message: error.message };
    }
  }
}
