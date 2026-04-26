import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MovementsService } from '../movements/movements.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly movements: MovementsService,
  ) {}

  async getGlobalStats() {
    const today = new Date().toISOString().split('T')[0];

    const [totalSales, todaySales, creditSales, methods] = await Promise.all([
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
    ]);

    const topSellingItems = await this.prisma.sale_items.groupBy({
      by: ['productId'],
      _sum: { cantidad: true, subtotal: true },
      orderBy: { _sum: { cantidad: 'desc' } },
      take: 5,
    });

    const topProducts = await Promise.all(
      topSellingItems.map(async (item) => {
        const product = await this.prisma.products.findUnique({
          where: { id: item.productId },
        });
        return {
          nombre: product?.nombre || 'common.fallbacks.deleted_product',
          image: product?.image || '',
          totalVendido: item._sum.cantidad || 0,
          totalIngreso: item._sum.subtotal || 0,
        };
      }),
    );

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
      methodMap: formatMethods,
      topProducts,
    };
  }

  async getFullDashboardReport() {
    const today = new Date();
    const currentMonthStr = today.toISOString().slice(0, 7);
    const lastMonthStr = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      .toISOString()
      .slice(0, 7);
    const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1)
      .toISOString()
      .slice(0, 7);

    // 1. Estadísticas Globales y Comparativas
    const [
      salesStats,
      currentMonthSales,
      lastMonthSales,
      purchaseStats,
      inventoryStats,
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
    ]);

    const totalRevenue = salesStats._sum.total || 0;
    const purchasesTotal = purchaseStats._sum.total || 0;
    const inventoryValue = inventoryStats.reduce(
      (acc, p) => acc + p.stock * (p.costo || 0),
      0,
    );
    const lastMonthRevenue = lastMonthSales._sum.total || 0;
    const currentMonthRevenue = currentMonthSales._sum.total || 0;

    // 2. Tendencias de los últimos 6 meses (Raw SQL para paridad con SQLite CTE)
    const rawTrends: any[] = await this.prisma.$queryRaw`
      WITH RECURSIVE months(m) AS (
        SELECT ${sixMonthsAgo} UNION ALL SELECT strftime('%Y-%m', date(m || '-01', '+1 month')) FROM months WHERE m < ${currentMonthStr}
      )
      SELECT 
        m as mes_raw,
        (SELECT ROUND(COALESCE(SUM(total), 0), 2) FROM sales WHERE fecha LIKE m || '%') as sales,
        (SELECT ROUND(COALESCE(SUM(total), 0), 2) FROM purchases WHERE fecha LIKE m || '%') as purchases
      FROM months
    `;

    const trends = rawTrends.map((t) => {
      const monthDate = new Date(t.mes_raw + '-02');
      return {
        mes: t.mes_raw,
        mes_key: `month_${monthDate.getMonth()}`,
        sales: Number(t.sales),
        purchases: Number(t.purchases),
        profit: Number(t.sales) - Number(t.purchases),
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

    const topClientsEnriched = await Promise.all(
      topClients
        .filter((c) => c.clientId)
        .map(async (c) => {
          const client = await this.prisma.clients.findUnique({
            where: { id: c.clientId as number },
            select: { nombre: true },
          });
          return {
            clienteNombre: client?.nombre || 'common.fallbacks.anonymous',
            orders: c._count.id,
            totalSpent: c._sum.total,
          };
        }),
    );

    const topSuppliersEnriched = await Promise.all(
      topSuppliers
        .filter((s) => s.supplierId)
        .map(async (s) => {
          const supplier = await this.prisma.suppliers.findUnique({
            where: { id: s.supplierId },
            select: { nombre: true },
          });
          return {
            proveedor_nombre: supplier?.nombre || 'common.fallbacks.anonymous',
            orders: s._count.id,
            totalSpent: s._sum.total,
          };
        }),
    );

    const topProductsEnriched = await Promise.all(
      topProducts.map(async (p) => {
        const product = await this.prisma.products.findUnique({
          where: { id: p.productId },
          select: { nombre: true, sku: true },
        });
        return {
          nombre: product?.nombre,
          sku: product?.sku,
          totalSold: p._sum.cantidad,
          totalRevenue: p._sum.subtotal,
        };
      }),
    );

    return {
      overview: {
        totalSales: totalRevenue,
        totalPurchases: purchasesTotal,
        netProfit: totalRevenue - purchasesTotal,
        inventoryValue,
        revenueGrowth:
          lastMonthRevenue > 0
            ? (
                ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) *
                100
              ).toFixed(1)
            : '0.0',
        avgOrderValue:
          salesStats._count > 0
            ? (totalRevenue / salesStats._count).toFixed(2)
            : '0.00',
        profitMargin:
          totalRevenue > 0
            ? (((totalRevenue - purchasesTotal) / totalRevenue) * 100).toFixed(
                1,
              )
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
  }

  async getMovements() {
    return this.movements.findAll();
  }

  async getProductMovements(productId: number) {
    return this.movements.findByProduct(productId);
  }
}
