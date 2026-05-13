import React, { useMemo } from 'react';
import { Brain, Package, TrendingDown, ShoppingCart, AlertTriangle } from 'lucide-react';
import { useProductsQuery } from '@/features/inventory/services/useProducts';
import { useSalesQuery } from '@/features/sales/services/useSales';
import { parsePrice } from '@/utils/formatters';
import styles from './PredictionWidget.module.css';

interface ProductPrediction {
  id: number;
  nombre: string;
  sku: string;
  stock: number;
  daysRemaining: number;
  dailyRate: number;
  urgency: 'critical' | 'warning' | 'ok';
}

export const PredictionWidget: React.FC = () => {
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const { data: salesData } = useSalesQuery();

  const predictions = useMemo<ProductPrediction[]>(() => {
    const products = productsData?.data || [];
    const sales = salesData?.sales || salesData || [];

    if (!products.length || !sales.length) return [];

    // Build units-sold-per-product map using last 30 days
    const now = new Date();
    const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const unitsSold: Record<number, number> = {};
    for (const sale of sales as any[]) {
      if (!sale.createdAt || new Date(sale.createdAt) < cutoff) continue;
      for (const item of (sale.items || sale.saleItems || [])) {
        const pid = item.productId ?? item.product_id;
        if (pid) {
          unitsSold[pid] = (unitsSold[pid] || 0) + (item.quantity || item.cantidad || 1);
        }
      }
    }

    const result: ProductPrediction[] = [];

    for (const p of products) {
      const sold = unitsSold[p.id] || 0;
      const dailyRate = sold / 30;
      const stock = p.stock ?? 0;

      if (dailyRate <= 0 || stock <= 0) continue;

      const daysRemaining = Math.round(stock / dailyRate);
      if (daysRemaining > 60) continue; // Only show products with <60 days

      const urgency: ProductPrediction['urgency'] =
        daysRemaining <= 7 ? 'critical' : daysRemaining <= 20 ? 'warning' : 'ok';

      result.push({
        id: p.id,
        nombre: p.nombre,
        sku: p.sku || `#${p.id}`,
        stock,
        daysRemaining,
        dailyRate: parseFloat(dailyRate.toFixed(2)),
        urgency,
      });
    }

    return result.sort((a, b) => a.daysRemaining - b.daysRemaining).slice(0, 6);
  }, [productsData, salesData]);

  if (!predictions.length) {
    return (
      <div className={styles.widget}>
        <div className={styles.header}>
          <div className={styles.headerIcon}>
            <Brain size={18} />
          </div>
          <div>
            <h3 className={styles.title}>Predicción de Reabastecimiento IA</h3>
            <p className={styles.subtitle}>Basado en velocidad de ventas (últimos 30 días)</p>
          </div>
        </div>
        <div className={styles.empty}>
          <Package size={32} className={styles.emptyIcon} />
          <p>Sin datos suficientes para calcular predicciones</p>
          <span>Necesita historial de ventas con ítems detallados</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.widget}>
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <Brain size={18} />
        </div>
        <div>
          <h3 className={styles.title}>Predicción de Reabastecimiento IA</h3>
          <p className={styles.subtitle}>Top {predictions.length} críticos — velocidad últimos 30 días</p>
        </div>
        <span className={styles.aiBadge}>AI</span>
      </div>

      <div className={styles.list}>
        {predictions.map(p => {
          const fillPct = Math.min(100, Math.max(4, (p.daysRemaining / 60) * 100));
          return (
            <div key={p.id} className={`${styles.item} ${styles[`item_${p.urgency}`]}`}>
              <div className={styles.itemHeader}>
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{p.nombre}</span>
                  <span className={styles.itemSku}>{p.sku}</span>
                </div>
                <div className={styles.itemMeta}>
                  {p.urgency === 'critical' && <AlertTriangle size={13} className={styles.alertIcon} />}
                  <div className={styles.daysBox}>
                    <span className={styles.daysNum}>{p.daysRemaining}</span>
                    <span className={styles.daysLabel}>días</span>
                  </div>
                </div>
              </div>

              <div className={styles.barTrack}>
                <div
                  className={`${styles.barFill} ${styles[`bar_${p.urgency}`]}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>

              <div className={styles.itemFooter}>
                <span className={styles.stockInfo}>
                  <Package size={11} /> {p.stock} uds. en stock
                </span>
                <span className={styles.rateInfo}>
                  <TrendingDown size={11} /> {p.dailyRate}/día
                </span>
                <button className={styles.orderBtn} onClick={() => {}}>
                  <ShoppingCart size={11} /> Pedir
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PredictionWidget;
