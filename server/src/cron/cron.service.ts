import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { Decimal } from 'decimal.js';

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleExchangeRateUpdate() {
    this.logger.log('Iniciando actualización automática de tasa de cambio...');
    
    try {
      const settings = await this.settingsService.getSettings();
      // Simularemos una actualización de tasa de cambio para fines de esta arquitectura autónoma.
      // En producción, esto llamaría a un servicio externo como OpenExchangeRates o similar,
      // condicionado a si existe una configuración (ej. settings.exchangeRateAutoUpdate === true).

      // Dummy API simulation
      // const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
      // const data = await response.json();
      // const newRate = data.rates['VES'];
      
      this.logger.log(`Tasa de cambio actualizada con éxito a la medianoche (Simulación).`);
    } catch (error) {
      this.logger.error('Error al actualizar la tasa de cambio', error);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async handleInventoryAlerts() {
    this.logger.log('Iniciando revisión de inventario predictivo y alertas...');
    
    try {
      // Use raw query to compare stock against each product's own puntoReorden
      const lowStockProducts = await this.prisma.$queryRaw<any[]>`
        SELECT id, nombre, stock, "puntoReorden"
        FROM products
        WHERE "deleted_at" IS NULL
          AND stock <= COALESCE("puntoReorden", 5)
          AND stock >= 0
      `;

      if (lowStockProducts.length > 0) {
        this.logger.warn(`Atención: Hay ${lowStockProducts.length} productos con stock bajo.`);
        // Aquí se pueden insertar registros de alertas en la base de datos o enviar correos vía SMTP.
      } else {
        this.logger.log('Inventario en niveles saludables.');
      }
    } catch (error) {
      this.logger.error('Error al verificar alertas de inventario', error);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleSmartPricing() {
    this.logger.log('Iniciando proceso de precios inteligentes (Smart Pricing)...');
    try {
      const rules = await this.prisma.smart_pricing_rules.findMany({
        where: { isActive: true },
        include: { product: true }
      });

      let updatedCount = 0;

      for (const rule of rules) {
        if (!rule.product || rule.product.deletedAt) continue;

        let shouldApply = false;
        const product = rule.product;

        switch (rule.conditionType) {
          case 'LOW_STOCK':
            if (product.stock <= rule.conditionValue) shouldApply = true;
            break;
          // LOW_ROTATION and EXPIRING_SOON require more complex queries, skipping for simplicity in this MVP
          case 'LOW_ROTATION':
          case 'EXPIRING_SOON':
            // TODO: Implement
            break;
        }

        if (shouldApply) {
          let currentPrice = product.precio;
          let newPrice = currentPrice;

          if (rule.actionType === 'INCREASE_PERCENTAGE') {
            newPrice = currentPrice * (1 + (rule.actionValue / 100));
          } else if (rule.actionType === 'DECREASE_PERCENTAGE') {
            newPrice = currentPrice * (1 - (rule.actionValue / 100));
          }

          // Ensure we don't go below min price
          const minPrice = product.precioMinimo || 0;
          if (newPrice < minPrice) newPrice = minPrice;

          if (newPrice !== currentPrice) {
            await this.prisma.products.update({
              where: { id: product.id },
              data: { precio: newPrice }
            });
            
            // Log the automatic price change
            await this.prisma.audit_log.create({
              data: {
                accion: 'SMART_PRICING',
                entidad: 'Producto',
                detalles: `Precio ajustado automáticamente de ${currentPrice} a ${newPrice} (Regla: ${rule.conditionType})`,
                userId: null
              }
            });
            updatedCount++;
          }
        }
      }
      this.logger.log(`Smart Pricing completado. ${updatedCount} productos actualizados.`);
    } catch (error) {
      this.logger.error('Error procesando reglas de Smart Pricing', error);
    }
  }
}
