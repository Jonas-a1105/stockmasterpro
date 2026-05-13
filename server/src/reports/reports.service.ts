import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MovementsService } from '../movements/movements.service';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly movements: MovementsService,
  ) {}

  async getGlobalStats() {
    try {
      const today = new Date().toISOString().split('T')[0];

      const [
        totalSales,
        todaySales,
        creditSales,
        methods,
        productCount,
        allExpenses,
        todayExp,
      ] = await Promise.all([
        this.prisma.sales.aggregate({
          _count: true,
          _sum: { total: true },
        }),
        this.prisma.sales.aggregate({
          where: { fecha: today },
          _count: true,
          _sum: { total: true },
        }),
        this.prisma.sales.aggregate({
          where: { metodoPago: 'CRÉDITO' },
          _count: true,
          _sum: { total: true },
        }),
        this.prisma.sales.groupBy({
          by: ['metodoPago'],
          _count: true,
        }),
        this.prisma.products.count(),
        this.prisma.expense.aggregate({
          _sum: { amount: true },
        }),
        this.prisma.expense.aggregate({
          where: { date: { gte: new Date(today) } },
          _sum: { amount: true },
        }),
      ]);

      // Count low stock using raw SQL as Prisma doesn't support column-to-column comparison in SQLite easily
      const lowStockRaw: any[] = await this.prisma.$queryRaw`
        SELECT COUNT(*) as count FROM products WHERE stock <= stockMin AND stockMin > 0
      `;
      const lowStockProducts = Number(lowStockRaw[0]?.count || 0);

      const topSellingItems = await this.prisma.sale_items.groupBy({
        by: ['productId'],
        _sum: { cantidad: true, subtotal: true },
        orderBy: { _sum: { cantidad: 'desc' } },
        take: 5,
      });

      // Avoid N+1 by fetching all products at once
      const productIds = topSellingItems.map((item) => item.productId);
      const products = await this.prisma.products.findMany({
        where: { id: { in: productIds } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      const topProducts = topSellingItems.map((item) => {
        const product = productMap.get(item.productId);
        return {
          nombre: product?.nombre || 'common.fallbacks.deleted_product',
          image: product?.image || '',
          totalVendido: item._sum.cantidad || 0,
          totalIngreso: item._sum.subtotal || 0,
        };
      });

      const formatMethods: Record<string, number> = {
        EFECTIVO: 0,
        TRANSFERENCIA: 0,
        CRÉDITO: 0,
      };
      methods.forEach((m) => {
        if (m.metodoPago) {
          const key = m.metodoPago.toUpperCase();
          if (key in formatMethods) {
            formatMethods[key] = m._count;
          }
        }
      });

      return {
        totalSales: totalSales._count,
        totalRevenue: totalSales._sum.total || 0,
        todaySales: todaySales._count,
        todayRevenue: todaySales._sum.total || 0,
        creditSales: creditSales._sum.total || 0,
        creditCount: creditSales._count,
        totalProducts: productCount,
        lowStockProducts,
        methodMap: formatMethods,
        topProducts,
        totalExpenses: Number(allExpenses._sum.amount || 0),
        todayExpenses: Number(todayExp._sum.amount || 0),
      };
    } catch (error) {
      this.logger.error(
        `Error in getGlobalStats: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Error al calcular estadísticas globales',
      );
    }
  }

  async getFullDashboardReport() {
    try {
      const today = new Date();
      const currentMonthStr = today.toISOString().slice(0, 7);
      const lastMonthStr = new Date(
        today.getFullYear(),
        today.getMonth() - 1,
        1,
      )
        .toISOString()
        .slice(0, 7);
      const sixMonthsAgo = new Date(
        today.getFullYear(),
        today.getMonth() - 5,
        1,
      )
        .toISOString()
        .slice(0, 7);

      // 1. Estadísticas Globales y Comparativas
      const [
        salesStats,
        currentMonthSales,
        lastMonthSales,
        purchaseStats,
        inventoryStats,
        expenseStats,
      ] = await Promise.all([
        this.prisma.sales.aggregate({ _count: true, _sum: { total: true } }),
        this.prisma.sales.aggregate({
          where: { fecha: { startsWith: currentMonthStr } },
          _sum: { total: true },
        }),
        this.prisma.sales.aggregate({
          where: { fecha: { startsWith: lastMonthStr } },
          _sum: { total: true },
        }),
        this.prisma.purchases.aggregate({ _sum: { total: true } }),
        this.prisma.products.findMany({ select: { stock: true, costo: true } }),
        this.prisma.expense.aggregate({ _sum: { amount: true } }),
      ]);

      const totalRevenue = salesStats._sum.total || 0;
      const purchasesTotal = purchaseStats._sum.total || 0;
      const inventoryValue = inventoryStats.reduce(
        (acc, p) => acc + p.stock * (p.costo || 0),
        0,
      );
      const lastMonthRevenue = lastMonthSales._sum.total || 0;
      const currentMonthRevenue = currentMonthSales._sum.total || 0;
      const totalExpensesValue = Number(expenseStats._sum.amount || 0);

      // 2. Tendencias de los últimos 6 meses
      const rawTrends: any[] = await this.prisma.$queryRaw`
        WITH RECURSIVE months(m) AS (
          SELECT ${sixMonthsAgo} UNION ALL SELECT strftime('%Y-%m', date(m || '-01', '+1 month')) FROM months WHERE m < ${currentMonthStr}
        )
        SELECT 
          m as mes_raw,
          (SELECT ROUND(COALESCE(SUM(total), 0), 2) FROM sales WHERE fecha LIKE m || '%') as sales,
          (SELECT ROUND(COALESCE(SUM(total), 0), 2) FROM purchases WHERE fecha LIKE m || '%') as purchases,
          (SELECT ROUND(COALESCE(SUM(amount), 0), 2) FROM Expense WHERE date LIKE m || '%') as expenses
        FROM months
      `;

      const trends = rawTrends.map((t) => {
        const monthDate = new Date(t.mes_raw + '-02');
        return {
          mes: t.mes_raw,
          mes_key: `month_${monthDate.getMonth()}`,
          sales: Number(t.sales),
          purchases: Number(t.purchases),
          expenses: Number(t.expenses),
          profit: Number(t.sales) - Number(t.purchases) - Number(t.expenses),
        };
      });

      // 3. Distribución por Categorías
      const categoryRaw: any[] = await this.prisma.$queryRaw`
        SELECT p.categoria as name, SUM(si.subtotal) as value
        FROM sale_items si JOIN products p ON si.product_id = p.id
        GROUP BY p.categoria ORDER BY value DESC
      `;

      const categoryDistribution = categoryRaw.map((c) => ({
        name: c.name || 'common.fallbacks.general',
        value: Number(c.value),
      }));

      // 4. Salud de Inventario y Mejores Clientes/Proveedores
      const inventoryHealthRaw: any[] = await this.prisma.$queryRaw`
        SELECT id, nombre, sku, stock, stockMin FROM products WHERE stock <= stockMin AND stockMin > 0 ORDER BY stock ASC LIMIT 10
      `;
      const inventoryHealth = inventoryHealthRaw;

      const [topClients, topSuppliers, movementLedger, topProducts] =
        await Promise.all([
          this.prisma.sales.groupBy({
            by: ['clientId'],
            _count: { id: true },
            _sum: { total: true },
            orderBy: { _sum: { total: 'desc' } },
            take: 10,
          }),
          this.prisma.purchases.groupBy({
            by: ['supplierId'],
            _count: { id: true },
            _sum: { total: true },
            orderBy: { _sum: { total: 'desc' } },
            take: 10,
          }),
          this.movements.findLatest(50),
          this.prisma.sale_items.groupBy({
            by: ['productId'],
            _sum: { cantidad: true, subtotal: true },
            orderBy: { _sum: { cantidad: 'desc' } },
            take: 10,
          }),
        ]);

      // Optimize Top Clients (Bulk fetch)
      const clientIds = topClients
        .map((c) => c.clientId)
        .filter(Boolean) as number[];
      const clients = await this.prisma.clients.findMany({
        where: { id: { in: clientIds } },
        select: { id: true, nombre: true },
      });
      const clientMap = new Map(clients.map((c) => [c.id, c]));

      const topClientsEnriched = topClients
        .filter((c) => c.clientId)
        .map((c) => {
          const client = clientMap.get(c.clientId as number);
          return {
            clienteNombre: client?.nombre || 'common.fallbacks.anonymous',
            orders: c._count.id,
            totalSpent: c._sum.total,
          };
        });

      // Optimize Top Suppliers (Bulk fetch)
      const supplierIds = topSuppliers.map((s) => s.supplierId).filter(Boolean);
      const suppliers = await this.prisma.suppliers.findMany({
        where: { id: { in: supplierIds } },
        select: { id: true, nombre: true },
      });
      const supplierMap = new Map(suppliers.map((s) => [s.id, s]));

      const topSuppliersEnriched = topSuppliers
        .filter((s) => s.supplierId)
        .map((s) => {
          const supplier = supplierMap.get(s.supplierId);
          return {
            proveedor_nombre: supplier?.nombre || 'common.fallbacks.anonymous',
            orders: s._count.id,
            totalSpent: s._sum.total,
          };
        });

      // Optimize Top Products (Bulk fetch)
      const topProdIds = topProducts.map((p) => p.productId);
      const products = await this.prisma.products.findMany({
        where: { id: { in: topProdIds } },
        select: { id: true, nombre: true, sku: true },
      });
      const prodMap = new Map(products.map((p) => [p.id, p]));

      const topProductsEnriched = topProducts.map((p) => {
        const product = prodMap.get(p.productId);
        return {
          nombre: product?.nombre,
          sku: product?.sku,
          totalSold: p._sum.cantidad,
          totalRevenue: p._sum.subtotal,
        };
      });

      return {
        overview: {
          totalSales: totalRevenue,
          totalPurchases: purchasesTotal,
          totalExpenses: totalExpensesValue,
          netProfit: totalRevenue - purchasesTotal - totalExpensesValue,
          inventoryValue,
          revenueGrowth:
            lastMonthRevenue > 0
              ? (
                  ((currentMonthRevenue - lastMonthRevenue) /
                    lastMonthRevenue) *
                  100
                ).toFixed(1)
              : '0.0',
          avgOrderValue:
            salesStats._count > 0
              ? (totalRevenue / salesStats._count).toFixed(2)
              : '0.00',
          profitMargin:
            totalRevenue > 0
              ? (
                  ((totalRevenue - purchasesTotal) / totalRevenue) *
                  100
                ).toFixed(1)
              : '0.0',
        },
        categoryDistribution,
        topSellingProducts: topProductsEnriched,
        movementLedger: movementLedger.map((m) => ({
          id: m.id,
          tipo: m.tipo,
          cantidad: m.cantidad,
          razon: m.motivo,
          fecha: m.fecha,
          productoNombre: m.product.nombre,
        })),
        inventoryHealth: inventoryHealth.map((p) => ({
          nombre: p.nombre,
          sku: p.sku,
          stock: p.stock,
          stockMin: p.stockMin,
        })),
        topClients: topClientsEnriched,
        topSuppliers: topSuppliersEnriched,
        trends,
      };
    } catch (error) {
      this.logger.error(
        `Error in getFullDashboardReport: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Error al generar reporte detallado',
      );
    }
  }

  async getMovements() {
    return this.movements.findAll();
  }

  async getProductMovements(productId: number) {
    return this.movements.findByProduct(productId);
  }

  async getAuditLogs() {
    return this.prisma.audit_log.findMany({
      orderBy: { id: 'desc' },
      take: 200, // Limit to recent logs
    });
  }

  async getInventoryAtDate(date: string) {
    try {
      const products = await this.prisma.products.findMany({
        select: {
          id: true,
          nombre: true,
          sku: true,
          stock: true,
        }
      });

      const movements = await this.prisma.product_movements.findMany({
        where: {
          fecha: { gte: date }
        },
        orderBy: { fecha: 'desc' }
      });

      const historicalInventory = products.map(product => {
        const productMovements = movements.filter(m => m.productId === product.id);
        let historicalStock = product.stock;

        // Si retrocedemos en el tiempo:
        // Una ENTRADA reduce el stock histórico (porque en el pasado no había entrado aún)
        // Una SALIDA aumenta el stock histórico (porque en el pasado no había salido aún)
        productMovements.forEach(m => {
          if (m.tipo === 'ENTRADA') {
            historicalStock -= m.cantidad;
          } else {
            historicalStock += m.cantidad;
          }
        });

        return {
          ...product,
          historicalStock
        };
      });

      return historicalInventory;
    } catch (error) {
      this.logger.error(`Error in getInventoryAtDate: ${error.message}`);
      throw new InternalServerErrorException('Error al calcular inventario histórico');
    }
  }
}
