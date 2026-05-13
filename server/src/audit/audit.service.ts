import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async getLogs(limit: number = 100) {
    return this.prisma.audit_log.findMany({
      orderBy: { id: 'desc' },
      take: limit,
    });
  }

  /**
   * Reconstruye el inventario a una fecha específica usando movimientos históricos.
   * Lógica: StockActual - Movimientos(Entradas entre Fecha y Hoy) + Movimientos(Salidas entre Fecha y Hoy)
   */
  async getInventorySnapshot(date: Date) {
    const products = await this.prisma.products.findMany({
      select: { 
        id: true, 
        nombre: true, 
        sku: true, 
        stock: true,
        categoria: true,
        precioVES: true 
      }
    });

    const movements = await this.prisma.product_movements.findMany({
      where: {
        fecha: {
          gte: date.toISOString()
        }
      }
    });

    return products.map(product => {
      const productMovements = movements.filter(m => m.productId === product.id);
      let historicalStock = product.stock;

      productMovements.forEach(m => {
        // Tipos que aumentaron el stock en el pasado (hay que restarlos para volver atrás)
        if (['ENTRADA', 'COMPRA', 'AJUSTE_MAS'].includes(m.tipo)) {
          historicalStock -= m.cantidad;
        } 
        // Tipos que disminuyeron el stock en el pasado (hay que sumarlos para volver atrás)
        else if (['SALIDA', 'VENTA', 'AJUSTE_MENOS'].includes(m.tipo)) {
          historicalStock += m.cantidad;
        }
      });

      return {
        ...product,
        historicalStock
      };
    });
  }

  async getGlobalStats() {
    const totalLogs = await this.prisma.audit_log.count();
    const latestMovements = await this.prisma.product_movements.count();
    const systemHealth = 100; // Placeholder para lógica de integridad

    return {
      totalLogs,
      latestMovements,
      systemHealth
    };
  }
}
