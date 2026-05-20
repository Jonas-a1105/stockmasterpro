import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus, ArrowUpRight, AlertTriangle, DollarSign, Activity,
  Users, Settings, PieChart, ChevronRight, ArrowRight,
  TrendingUp, Package, Target, Receipt, RefreshCw, Landmark,
  AlertCircle, CheckCircle2, BarChart3, FileText, Sliders,
  AlertOctagon, ShieldAlert, LayoutGrid
} from 'lucide-react';
import { StatsBar, SyncIndicator, LoadingOverlay } from '@/components/shared';
import { useStore } from '@/store/useStore';
import { formatPrice, parsePrice } from '@/utils/formatters';
import { useDashboardStatsQuery } from '@/features/reports/services/useReports';
import { useProductsQuery } from '@/features/inventory/services/useProducts';
import { useSalesQuery } from '@/features/sales/services/useSales';
import { usePurchasesQuery } from '@/features/purchases/services/usePurchases';
import styles from './MainDashboard.module.css';
import { PredictionWidget } from '../PredictionWidget/PredictionWidget';
import { LeaderboardWidget } from '@/features/reports/components/LeaderboardWidget/LeaderboardWidget';

interface ChartDataPoint {
  name: string;
  salesCount: number;
  purchasesCount: number;
  salesRevenue: number;
  purchasesTotal: number;
  fullDate: string;
}

interface DashboardStats {
  totalRevenue?: number;
  todayRevenue?: number;
  todaySales?: number;
}

export const MainDashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, openModal } = useStore();

  const [chartMode, setChartMode] = useState('ventas');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'Completo' | 'Bajo Stock'>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [alertResolved, setAlertResolved] = useState(false);
  const [reorderOptimo, setReorderOptimo] = useState(false);
  const [extraValue, setExtraValue] = useState(0);

  useEffect(() => {
    const handleGlobalSearch = (e: Event) => {
      const customEvent = e as CustomEvent;
      setSearchTerm(customEvent.detail || '');
    };
    window.addEventListener('global-search', handleGlobalSearch);
    return () => window.removeEventListener('global-search', handleGlobalSearch);
  }, []);

  const { data: statsData, isLoading: statsLoading, isFetching: statsFetching } = useDashboardStatsQuery();
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const { data: salesData } = useSalesQuery();
  const { data: purchasesData } = usePurchasesQuery();

  const stats = useMemo(() => {
    const products = productsData?.data || [];
    const dashboardStats: DashboardStats = statsData || {};
    const sales = salesData?.sales || salesData || [];
    const purchases = purchasesData?.purchases || purchasesData || [];

    const totalValue = products.reduce((acc, p) => acc + (parsePrice(p.precio) * (p.stock || 0)), 0) + extraValue;
    const rawLowStockCount = products.filter(p => p.stock <= (p.stockMin || 5)).length;
    const lowStockCount = alertResolved ? Math.max(0, rawLowStockCount - 1) : rawLowStockCount;
    const totalProducts = products.length;

    const totalRevenue = dashboardStats.totalRevenue || 0;
    const todayRevenue = dashboardStats.todayRevenue || 0;
    const todaySalesCount = dashboardStats.todaySales || 0;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const yesterdayRevenue = (Array.isArray(sales) ? sales : [])
      .filter(s => s && s.fecha === yesterdayStr)
      .reduce((acc, s) => acc + (parsePrice(s?.total) || 0), 0);

    const salesGrowth = yesterdayRevenue > 0
      ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue * 100).toFixed(1)
      : '0.0';

    const healthyCount = totalProducts - lowStockCount;
    const healthyPercent = totalProducts > 0 ? Math.round((healthyCount / totalProducts) * 100) : 0;
    const lowPercent = 100 - healthyPercent;

    const days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const chartData: ChartDataPoint[] = days.map((day, i) => {
      const daySales = (Array.isArray(sales) ? sales : []).filter(s => s && s.fecha === day);
      const dayPurchases = (Array.isArray(purchases) ? purchases : []).filter(p => p && p.fecha === day);
      return {
        name: `${t('common.day') || 'Día'} 0${i + 1}`,
        salesCount: daySales.length,
        purchasesCount: dayPurchases.length,
        salesRevenue: daySales.reduce((acc, s) => acc + (parsePrice(s?.total) || 0), 0),
        purchasesTotal: dayPurchases.reduce((acc, p) => acc + (parsePrice(p?.total) || 0), 0),
        fullDate: day
      };
    });

    const stockIdealPercent = totalProducts > 0 ? Math.round((healthyCount / totalProducts) * 100) : 0;
    const goalAmount = 1000;
    const goalPercent = Math.round((todayRevenue / goalAmount) * 100);

    // Ticket Promedio: total revenue / number of unique sales
    const totalSalesArr = Array.isArray(sales) ? sales : [];
    const avgTicket = totalSalesArr.length > 0
      ? (totalSalesArr.reduce((acc, s) => acc + (parsePrice(s?.total) || 0), 0) / totalSalesArr.length)
      : 0;

    // Punto de Reorden: products that need reorder based on avg daily sales velocity
    const reorderProducts = products
      .map(p => {
        const soldQty = totalSalesArr
          .flatMap(s => s?.items || [])
          .filter((item: { productId?: number; producto_id?: number }) =>
            (item?.productId ?? item?.producto_id) === p.id
          )
          .reduce((acc: number, item: { cantidad?: number }) => acc + (item?.cantidad || 0), 0);
        const avgDailySales = soldQty / 30; // avg over 30 days
        const leadTimeDays = 3; // assumed supplier lead time
        const reorderPoint = Math.ceil(avgDailySales * leadTimeDays) || (p.stockMin || 5);
        return { ...p, reorderPoint, avgDailySales: parseFloat(avgDailySales.toFixed(2)) };
      })
      .filter(p => p.stock <= p.reorderPoint)
      .sort((a, b) => (a.stock / (a.reorderPoint || 1)) - (b.stock / (b.reorderPoint || 1)))
      .slice(0, 4);

    return {
      totalValue,
      lowStockCount,
      totalRevenue,
      todayRevenue,
      todaySalesCount,
      salesGrowth,
      chartData,
      totalProducts,
      healthyCount,
      healthyPercent,
      lowPercent,
      stockIdealPercent,
      goalPercent,
      products,
      avgTicket,
      reorderProducts,
      lowStockProducts: products.filter(p => p.stock <= (p.stockMin || 5)).slice(0, 2)
    };
  }, [productsData, salesData, purchasesData, statsData, chartMode, t, extraValue, alertResolved]);

  const chartPaths = useMemo(() => {
    const data = stats.chartData;
    if (!data || data.length === 0) return null;

    const primary = data.map(d => d.salesRevenue);
    const secondary = data.map(d => d.purchasesTotal);

    const allValues = [...primary, ...secondary].filter(v => !isNaN(v) && v !== null);
    const rawMax = allValues.length > 0 ? Math.max(...allValues) : 0;

    let yMax;
    if (isNaN(rawMax) || rawMax <= 0) {
      yMax = 100;
    } else {
      try {
        const log = Math.log10(rawMax);
        const magnitude = Math.pow(10, Math.floor(isFinite(log) ? log : 0));
        yMax = Math.ceil(rawMax / (magnitude || 1)) * (magnitude || 1);
        if (yMax === rawMax) yMax += (magnitude || 1);
      } catch (e) {
        console.error("Error calculating yMax:", e);
        yMax = 100;
      }
    }

    const yLabels = [0, 1, 2, 3, 4].map(i => {
      try {
        const val = (yMax / 4) * (4 - i);
        if (isNaN(val)) return '0';
        if (val >= 1000) return `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}K`;
        return `${Math.round(val)}`;
      } catch (e) {
        return '0';
      }
    });

    const W = 600, H = 200;
    const toPoints = (values: number[]) => (values || []).map((v, i) => {
      const val = parseFloat(String(v)) || 0;
      const safeYMax = yMax || 100;
      return {
        x: (i / (Math.max(1, (values.length - 1)))) * W,
        y: H - (val / safeYMax) * H
      };
    });

    const smoothPath = (points: Array<{ x: number; y: number }>) => {
      if (points.length < 2) return '';
      let d = `M${points[0].x},${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        const p0 = points[i - 1];
        const p1 = points[i];
        const cpx = (p0.x + p1.x) / 2;
        d += ` C${cpx},${p0.y} ${cpx},${p1.y} ${p1.x},${p1.y}`;
      }
      return d;
    };

    const primaryPts = toPoints(primary);
    const secondaryPts = toPoints(secondary);

    const primaryLine = smoothPath(primaryPts);
    const secondaryLine = smoothPath(secondaryPts);
    const areaPath = primaryLine + ` L${W},${H} L0,${H} Z`;

    let peakIdx = 0;
    let peakVal = primary[0];
    primary.forEach((v, i) => { if (v > peakVal) { peakVal = v; peakIdx = i; } });

    const peakPoint = primaryPts[peakIdx];
    const peakFormatted = peakVal >= 1000
      ? `$${(peakVal / 1000).toFixed(peakVal >= 10000 ? 1 : 0).replace(/\.0$/, '')}K`
      : formatPrice(peakVal);

    return {
      primaryLine,
      secondaryLine,
      areaPath,
      yLabels,
      yMax,
      primaryPts,
      peakPoint,
      peakFormatted,
      peakIdx,
      W, H
    };
  }, [stats.chartData]);

  const filteredProducts = useMemo(() => {
    let list = stats.products || [];
    if (searchTerm) {
      list = list.filter(p => p.nombre.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (statusFilter !== 'todos') {
      list = list.filter(p => {
        const isLow = p.stock <= (p.stockMin || 5);
        const status = isLow ? 'Bajo Stock' : 'Completo';
        return status === statusFilter;
      });
    }
    return list;
  }, [stats.products, searchTerm, statusFilter]);

  const handleNavigation = (module: string) => {
    navigate(`/${module === 'dashboard' ? '' : module}`);
  };

  return (
    <div className={`${styles.root} animate-in fade-in`}>
      <LoadingOverlay isLoading={statsLoading} hasData={statsData !== null} />
      <SyncIndicator isFetching={statsFetching} hasData={statsData !== null} />

      <div className={styles.container}>

        {/* FILA 1: MÉTRICAS CLAVE RE-DISEÑADAS */}
        <div className={styles.metricsGrid}>
          {/* Tarjeta 1: Valor Inventario */}
          <div className={styles.metricCard}>
            <div className={`${styles.metricHoverBar} ${styles.hoverGreen}`}></div>
            <div className={styles.metricHeader}>
              <span className={styles.metricLabel}>{t('dashboard.inventory_value') || 'Valor de Inventario'}</span>
              <div className={`${styles.metricIconWrap} ${styles.wrapGreen}`}>
                <DollarSign size={16} />
              </div>
            </div>
            <div className={styles.metricBody}>
              <p className={styles.metricValue}>{stats.totalValue >= 1000000 ? `${(stats.totalValue / 1000000).toFixed(2)}M` : formatPrice(stats.totalValue)}</p>
              <svg className={styles.metricSparklineGreen} viewBox="0 0 50 20">
                <path d="M0,15 Q12,10 25,12 T50,4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Tarjeta 2: Bajo Stock */}
          <div className={styles.metricCard}>
            <div className={`${styles.metricHoverBar} ${styles.hoverRed}`}></div>
            <div className={styles.metricHeader}>
              <span className={styles.metricLabel}>{t('dashboard.low_stock') || 'Bajo Stock'}</span>
              <div className={`${styles.metricIconWrap} ${styles.wrapRed}`}>
                <AlertCircle size={16} />
              </div>
            </div>
            <div className={styles.metricBody}>
              <p className={styles.metricValue}>{stats.lowStockCount}</p>
              <div className={styles.progressCircleWrap}>
                <svg className={styles.circularProgress} viewBox="0 0 36 36">
                  <circle className={styles.circularProgressBg} strokeWidth="3" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                  <circle className={styles.circularProgressFillRose} strokeDasharray={`${stats.lowPercent} 100`} strokeLinecap="round" strokeWidth="3.5" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                </svg>
              </div>
            </div>
          </div>

          {/* Tarjeta 3: Ventas de Hoy */}
          <div className={styles.metricCard}>
            <div className={`${styles.metricHoverBar} ${styles.hoverBlue}`}></div>
            <div className={styles.metricHeader}>
              <span className={styles.metricLabel}>{t('dashboard.today_sales') || 'Ventas de Hoy'}</span>
              <div className={`${styles.metricIconWrap} ${styles.wrapBlue}`}>
                <Activity size={16} />
              </div>
            </div>
            <div className={styles.metricBody}>
              <p className={styles.metricValue}>{stats.todaySalesCount}</p>
              <svg className={styles.metricSparklineBlue} viewBox="0 0 50 20">
                <path d="M0,18 Q15,14 25,16 T50,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Tarjeta 4: Stock Ideal */}
          <div className={styles.metricCard}>
            <div className={`${styles.metricHoverBar} ${styles.hoverIndigo}`}></div>
            <div className={styles.metricHeader}>
              <span className={styles.metricLabel}>{t('dashboard.metrics.ideal_stock') || 'Stock Ideal'}</span>
              <div className={`${styles.metricIconWrap} ${styles.wrapIndigo}`}>
                <CheckCircle2 size={16} />
              </div>
            </div>
            <div className={styles.metricBody}>
              <p className={styles.metricValue}>{stats.stockIdealPercent}%</p>
              <div className={styles.progressCircleWrap}>
                <svg className={styles.circularProgress} viewBox="0 0 36 36">
                  <circle className={styles.circularProgressBg} strokeWidth="3" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                  <circle className={styles.circularProgressFillIndigo} strokeDasharray={`${stats.stockIdealPercent} 100`} strokeLinecap="round" strokeWidth="3.5" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                </svg>
              </div>
            </div>
          </div>

          {/* Tarjeta 5: Crecimiento */}
          <div className={styles.metricCard}>
            <div className={`${styles.metricHoverBar} ${styles.hoverGreen}`}></div>
            <div className={styles.metricHeader}>
              <span className={styles.metricLabel}>{t('dashboard.metrics.growth') || 'Crecimiento'}</span>
              <div className={`${styles.metricIconWrap} ${styles.wrapGreen}`}>
                <TrendingUp size={16} />
              </div>
            </div>
            <div className={styles.metricBody}>
              <p className={styles.metricValue}>+{stats.salesGrowth}%</p>
              <div className={styles.progressCircleWrap}>
                <svg className={styles.circularProgress} viewBox="0 0 36 36">
                  <circle className={styles.circularProgressBg} strokeWidth="3" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                  <circle className={styles.circularProgressFillEmerald} strokeDasharray={`${Math.min(100, Math.max(0, Math.round(parseFloat(stats.salesGrowth)))) || 14} 100`} strokeLinecap="round" strokeWidth="3.5" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                </svg>
              </div>
            </div>
          </div>

          {/* Tarjeta 6: Capacidad Almacén */}
          <div className={styles.metricCard}>
            <div className={`${styles.metricHoverBar} ${styles.hoverOrange}`}></div>
            <div className={styles.metricHeader}>
              <span className={styles.metricLabel}>{t('dashboard.metrics.warehouse_capacity') || 'Capacidad Almacén'}</span>
              <div className={`${styles.metricIconWrap} ${styles.wrapOrange}`}>
                <Package size={16} />
              </div>
            </div>
            <div className={styles.metricBody}>
              <p className={styles.metricValue}>{stats.healthyPercent}%</p>
              <div className={styles.progressCircleWrap}>
                <svg className={styles.circularProgress} viewBox="0 0 36 36">
                  <circle className={styles.circularProgressBg} strokeWidth="3" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                  <circle className={styles.circularProgressFillAmber} strokeDasharray={`${stats.healthyPercent} 100`} strokeLinecap="round" strokeWidth="3.5" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* SECCIÓN CENTRAL DE INFORMES (BENTO GRID) */}
        <div className={styles.mainGrid}>
          {/* COLUMNA IZQUIERDA: TENDENCIAS Y BITÁCORA */}
          <div className={styles.colLeft}>
            {/* Tendencia de Movimientos */}
            <div className={styles.dashboardCard}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleWrap}>
                  <h4>
                    <BarChart3 className={styles.chartHeaderIcon} />
                    {t('dashboard.trend_title') || 'Tendencia de Movimientos'}
                  </h4>
                  <p>{t('dashboard.trend_subtitle') || 'Volumen y flujos diarios del almacén en los últimos 7 días'}</p>
                </div>
                <div className={styles.chartModeControls}>
                  <button
                    onClick={() => setChartMode('ventas')}
                    className={`${styles.chartModeBtn} ${chartMode === 'ventas' ? styles.chartModeBtnActive : ''}`}
                  >
                    {t('dashboard.tabs.sales') || 'Ventas'}
                  </button>
                  <button
                    onClick={() => setChartMode('stock')}
                    className={`${styles.chartModeBtn} ${chartMode === 'stock' ? styles.chartModeBtnActive : ''}`}
                  >
                    {t('dashboard.tabs.stock') || 'Stock'}
                  </button>
                </div>
              </div>

              {/* Chart SVG */}
              <div className={styles.chartContainer}>
                {/* Horizontal grid lines */}
                <div className={styles.chartGridLines}>
                  {chartPaths && chartPaths.yLabels.map((lbl, idx) => (
                    <div key={idx} className={styles.chartGridLine}>
                      {lbl}
                    </div>
                  ))}
                </div>

                {chartPaths && (
                  <svg className={styles.chartSvg} viewBox={`0 0 ${chartPaths.W} ${chartPaths.H}`} preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chart-area-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={chartPaths.areaPath} fill="url(#chart-area-gradient)" className="transition-all duration-500" />
                    <path
                      d={chartPaths.primaryLine}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      className="transition-all duration-500"
                    />
                    <path
                      d={chartPaths.secondaryLine}
                      fill="none"
                      stroke="rgba(120, 113, 108, 0.4)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                      className="transition-all duration-500"
                    />
                    
                    {/* Interactive dots from chartData */}
                    <g>
                      {chartPaths.primaryPts.map((pt, idx) => (
                        <circle
                          key={idx}
                          cx={pt.x}
                          cy={pt.y}
                          r={5}
                          fill="#ffffff"
                          stroke="#f59e0b"
                          strokeWidth="3"
                          className={styles.chartDot}
                        />
                      ))}
                    </g>
                  </svg>
                )}

                {/* Tooltip dynamic position */}
                {chartPaths && chartPaths.peakPoint && (
                  <div
                    className={styles.chartTooltip}
                    style={{
                      left: `${Math.min(80, Math.max(5, (chartPaths.peakPoint.x / chartPaths.W) * 100))}%`,
                      bottom: `calc(${100 - (chartPaths.peakPoint.y / chartPaths.H) * 100}% + 8px)`
                    }}
                  >
                    <span className={styles.tooltipPingDot}></span>
                    <span>{chartPaths.peakFormatted}</span>
                  </div>
                )}
              </div>

              {/* Day Labels */}
              <div className={styles.chartDayLabels}>
                {stats.chartData.map((d, i) => (
                  <span key={i}>{d.name}</span>
                ))}
              </div>

              {/* Legend footer */}
              <div className={styles.chartLegendWrapper}>
                <span className={styles.legendItem}>
                  <span className={styles.legendDotActive}></span>
                  {chartMode === 'ventas' ? (t('dashboard.tabs.sales') || 'Ventas') : (t('dashboard.tabs.stock') || 'Stock')}
                </span>
                <span className={styles.legendItemMuted}>
                  <span className={styles.legendDotBase}></span>
                  {t('dashboard.metrics.warehouse_capacity') || 'Capacidad Base'}
                </span>
              </div>
            </div>

            {/* Bitácora de Existencias */}
            <div className={styles.dashboardCard}>
              <div className={styles.bitacoraHeader}>
                <div className={styles.cardTitleWrap}>
                  <h4 className={styles.bitacoraTitle}>
                    {t('dashboard.recent_activity') || 'Bitácora de Existencias'}
                  </h4>
                  <p className={styles.bitacoraSubtitle}>
                    {t('dashboard.recent_activity_desc') || 'Controladores de productos almacenados y flujos'}
                  </p>
                </div>
                
                {/* Filtros de Estado Interactivos */}
                <div className={styles.bitacoraFilterWrapper}>
                  <button 
                    onClick={() => {
                      (window as any).playFeedback?.('click');
                      setStatusFilter('todos');
                    }}
                    className={`${styles.bitacoraFilterBtn} ${
                      statusFilter === 'todos' ? styles.bitacoraFilterBtnActive : ''
                    }`}
                  >
                    Todos
                  </button>
                  <button 
                    onClick={() => {
                      (window as any).playFeedback?.('click');
                      setStatusFilter('Completo');
                    }}
                    className={`${styles.bitacoraFilterBtn} ${
                      statusFilter === 'Completo' ? styles.bitacoraFilterBtnActive : ''
                    }`}
                  >
                    Completos
                  </button>
                  <button 
                    onClick={() => {
                      (window as any).playFeedback?.('click');
                      setStatusFilter('Bajo Stock');
                    }}
                    className={`${styles.bitacoraFilterBtn} ${
                      statusFilter === 'Bajo Stock' ? styles.bitacoraFilterBtnActive : ''
                    }`}
                  >
                    Bajo Stock
                  </button>
                </div>
              </div>

              <div className={styles.tableWrapper}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>PRODUCTO</th>
                      <th>CANTIDAD (STOCK)</th>
                      <th>VALOR UNITARIO</th>
                      <th>VALOR TOTAL</th>
                      <th className={styles.textRight}>ESTADO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.slice(0, 5).map(p => {
                      const value = parsePrice(p.precio);
                      const total = value * (p.stock || 0);
                      const isLow = p.stock <= (p.stockMin || 5);
                      return (
                        <tr key={p.id} className={styles.tableRow}>
                          <td className={styles.tdFontBold}>{p.nombre}</td>
                          <td>{p.stock} Unidades</td>
                          <td>{formatPrice(p.precio)}</td>
                          <td className={styles.tdFontSemibold}>{formatPrice(total)}</td>
                          <td className={styles.tdTextRight}>
                            <span className={isLow ? styles.badgeDanger : styles.badgeSuccess}>
                              {isLow ? (t('inventory.status.low_stock') || 'Bajo Stock') : (t('inventory.status.in_stock') || 'Completo')}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={5} className={styles.tableNoData}>
                          No hay productos registrados
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA: ALERTAS Y ACCIONES */}
          <div className={styles.colRight}>
            {/* Salud e inventario */}
            <div className={styles.dashboardCard}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleWrap}>
                  <h4 className={styles.healthHeaderTitle}>Salud y Estado General</h4>
                  <span className={styles.healthAlertState}>
                    <span className={styles.healthAlertDot}></span>
                    STOCK EN ESTADO CRÍTICO
                  </span>
                </div>
              </div>

              <div className={`${styles.spaceY4} ${styles.my6}`}>
                <div className={styles.statusBarSection}>
                  <div className={styles.statusBarLabel}>
                    <span>Saludable</span>
                    <span className={styles.stoneTextColor}>{stats.healthyCount} Prod.</span>
                  </div>
                  <div className={styles.progressContainer}>
                    <div className={`${styles.progressFill} ${styles.progressFillStone}`} style={{ width: `${stats.healthyPercent}%` }} />
                  </div>
                </div>

                <div className={styles.statusBarSection}>
                  <div className={`${styles.statusBarLabel} ${styles.textRose500}`}>
                    <span>Bajo Stock</span>
                    <span>{stats.lowStockCount} Prod.</span>
                  </div>
                  <div className={styles.progressContainer}>
                    <div className={`${styles.progressFill} ${styles.progressFillRose}`} style={{ width: `${stats.lowPercent}%` }} />
                  </div>
                </div>
              </div>

              {/* Último Ingreso Tarjeta */}
              <div className={styles.lastInputCard}>
                <div className={styles.lastInputHeader}>
                  <span className={styles.lastInputLabel}>Último Ingreso</span>
                  <span className={styles.lastInputBadge}>Exitoso</span>
                </div>
                <p className={styles.lastInputName}>
                  {stats.products[0]?.nombre || 'Ninguno añadido en esta sesión'}
                </p>
                <span className={styles.lastInputTime}>
                  {stats.products[0] ? 'Hace unos momentos' : '-- : --'}
                </span>
              </div>
            </div>

            {/* Accesos Rápidos */}
            <div className={styles.dashboardCard}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleWrap}>
                  <h4 className={styles.healthHeaderTitle}>ACCIONES RÁPIDAS</h4>
                </div>
              </div>

              <div className={styles.spaceY3}>
                <button
                  onClick={() => handleNavigation('reports')}
                  className={styles.actionBtnLink}
                >
                  <span className={styles.actionBtnText}>
                    <FileText size={16} className={styles.actionBtnIcon} />
                    Reporte de Rentabilidad
                  </span>
                  <ChevronRight size={16} className={styles.actionBtnChevron} />
                </button>

                <button
                  onClick={() => handleNavigation('clients')}
                  className={styles.actionBtnPremium}
                >
                  <span className={styles.actionBtnPremiumText}>
                    <Users size={16} className="animate-pulse" />
                    Gestionar Clientes
                  </span>
                  <ChevronRight size={16} className={styles.actionBtnPremiumChevron} />
                </button>

                <button
                  onClick={() => handleNavigation('settings')}
                  className={styles.actionBtnLink}
                >
                  <span className={styles.actionBtnText}>
                    <Sliders size={16} className={styles.actionBtnIcon} />
                    Ajustes del Sistema
                  </span>
                  <ChevronRight size={16} className={styles.actionBtnChevron} />
                </button>
              </div>
            </div>

            {/* Alertas Críticas */}
            <div className={styles.dashboardCard}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleWrap}>
                  <h4 className={styles.alertCardTitle}>
                    <AlertOctagon size={18} />
                    Alertas Críticas
                  </h4>
                </div>
                <span className={styles.alertCardBadge}>Urgente</span>
              </div>

              <div className={styles.spaceY4}>
                {alertResolved ? (
                  <div className={styles.resolvedContainer}>
                    <div className={styles.resolvedHeader}>
                      <div className={styles.resolvedIconWrapper}>
                        <CheckCircle2 size={18} />
                      </div>
                      <div>
                        <h5 className={styles.resolvedTitle}>Alerta Resuelta</h5>
                        <p className={styles.resolvedDesc}>Todas las alertas de Pastillas de Freno han sido subsanadas. Próxima revisión programada.</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  stats.lowStockProducts.map((p, i) => (
                    <div key={i} className={styles.alertBox}>
                      <div className={styles.alertIcon}>
                        <ShieldAlert size={16} />
                      </div>
                      <div className={styles.alertContent}>
                        <h5>{p.nombre}</h5>
                        <p>{t('inventory.status.low_stock_details') || 'El stock está por debajo del punto de reorden de seguridad. Requiere acción inmediata de compra.'}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {stats.lowStockProducts.length === 0 && !alertResolved && (
                <div className={styles.tableNoData}>
                  ✓ No hay alertas críticas de stock
                </div>
              )}

              <button
                onClick={() => {
                  if (alertResolved) {
                    handleNavigation('inventory');
                  } else {
                    (window as any).playFeedback?.('success');
                    (window as any).mostrarMensaje?.('¡Se resolvió la alerta del stock crítico!');
                    setAlertResolved(true);
                  }
                }}
                className={`matte-btn-primary w-full ${styles.manageInventoryBtn}`}
              >
                {alertResolved ? "Ver Inventario Completo" : (t('dashboard.alerts.manage') || 'Gestionar Inventario')}
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* FILA 3: PIE DE PÁGINA / DETAILS */}
        <div className={styles.bottomGrid}>
          {/* Ticket Promedio */}
          <div className={styles.dashboardCard}>
            <div className={styles.avgTicketWrapper}>
              <div className={styles.avgTicketInner}>
                <div className={styles.avgTicketIconBg}>
                  <Receipt size={18} />
                </div>
                <div>
                  <p className={styles.avgTicketLabel}>{t('dashboard.avg_ticket') || 'TICKET PROMEDIO'}</p>
                  <h4 className={styles.avgTicketValue}>{formatPrice(stats.avgTicket)}</h4>
                </div>
              </div>
              <span className={styles.avgTicketPercentBadge}>+2.4%</span>
            </div>
          </div>

          {/* Punto de Reorden */}
          <div className={styles.dashboardCard}>
            <div className={styles.avgTicketWrapper}>
              <div className={styles.avgTicketInner}>
                <div className={styles.avgTicketIconBgOrange}>
                  <RefreshCw size={18} />
                </div>
                <div>
                  <p className={styles.avgTicketLabel}>{t('dashboard.reorder_point') || 'PUNTO DE REORDEN'}</p>
                  <h4 className={reorderOptimo ? styles.avgTicketReorderValueGreen : styles.avgTicketReorderValueRed}>
                    {reorderOptimo ? 'Óptimo Completo' : (stats.reorderProducts.length > 0 ? `${stats.reorderProducts.length} Prod. Críticos` : 'Crítico Activo')}
                  </h4>
                </div>
              </div>
              <button 
                onClick={() => {
                  (window as any).playFeedback?.('success');
                  (window as any).mostrarMensaje?.('Reabastecimiento de reorden ejecutado de forma masiva.');
                  setReorderOptimo(true);
                  setExtraValue(prev => prev + 12000);
                }} 
                className={styles.avgTicketBtn}
              >
                {reorderOptimo ? "Abastecido" : "Auto-completar"}
              </button>
            </div>
          </div>

          {/* Módulos Activos */}
          <div className={styles.dashboardCard}>
            <div className={styles.avgTicketWrapper}>
              <div className={styles.avgTicketInner}>
                <div className={styles.resolvedIconWrapper}>
                  <LayoutGrid size={18} />
                </div>
                <div>
                  <p className={styles.avgTicketLabel}>{t('dashboard.active_modules') || 'MÓDULOS ACTIVOS'}</p>
                  <h4 className={styles.avgTicketValue}>21</h4>
                </div>
              </div>
              <span className={styles.healthAlertDot}></span>
            </div>
          </div>
        </div>
      </div>

      {/* Leaderboard de Vendedores */}
      <div className={styles.leaderboardWrapper}>
        <LeaderboardWidget />
      </div>

      {/* AI Prediction Widget */}
      <PredictionWidget />
    </div>
  );
};

export default MainDashboard;