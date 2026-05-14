import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus, ArrowUpRight, AlertTriangle, DollarSign, Activity,
  Users, Settings, PieChart, ChevronRight, ArrowRight,
  TrendingUp, Package, Target, Receipt, RefreshCw, Landmark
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

  const { data: statsData, isLoading: statsLoading, isFetching: statsFetching } = useDashboardStatsQuery();
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const { data: salesData } = useSalesQuery();
  const { data: purchasesData } = usePurchasesQuery();

  const stats = useMemo(() => {
    const products = productsData?.data || [];
    const dashboardStats: DashboardStats = statsData || {};
    const sales = salesData?.sales || salesData || [];
    const purchases = purchasesData?.purchases || purchasesData || [];

    const totalValue = products.reduce((acc, p) => acc + (parsePrice(p.precio) * (p.stock || 0)), 0);
    const lowStockCount = products.filter(p => p.stock <= (p.stockMin || 5)).length;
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
  }, [productsData, salesData, purchasesData, statsData, chartMode, t]);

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

  const handleNavigation = (module: string) => {
    navigate(`/${module === 'dashboard' ? '' : module}`);
  };

  return (
    <div className={`${styles.root} animate-in fade-in`}>
      <LoadingOverlay isLoading={statsLoading} hasData={statsData !== null} />
      <SyncIndicator isFetching={statsFetching} hasData={statsData !== null} />

      <div className={styles.container}>
        <div className={styles.hero}>
          <div className={styles.heroLeft}>
            <h1 className="ftui-heading">
              {t('dashboard.greeting')}, {user?.nombre || t('common.admin')}
            </h1>
          </div>
        </div>

        <StatsBar
          stats={[
            {
              label: t('dashboard.inventory_value'),
              value: stats.totalValue >= 1000 ? `${(stats.totalValue / 1000).toFixed(1)}k` : formatPrice(stats.totalValue),
              icon: <DollarSign size={18} />,
              color: 'success'
            },
            {
              label: t('dashboard.low_stock'),
              value: stats.lowStockCount,
              icon: <AlertTriangle size={18} />,
              color: 'danger'
            },
            {
              label: t('dashboard.today_sales'),
              value: stats.todaySalesCount,
              icon: <Activity size={18} />,
              color: 'info'
            },
            {
              label: t('dashboard.metrics.ideal_stock'),
              value: `${stats.stockIdealPercent}%`,
              icon: <TrendingUp size={18} />,
              trend: stats.salesGrowth
            },
            {
              label: t('dashboard.metrics.growth'),
              value: `+${stats.salesGrowth}%`,
              icon: <Activity size={18} />,
              color: 'success'
            },
            {
              label: t('dashboard.metrics.warehouse_capacity'),
              value: `${stats.healthyPercent}%`,
              icon: <Package size={18} />,
              color: 'warning'
            },
            {
              label: t('dashboard.metrics.todays_goal'),
              value: `${stats.goalPercent}%`,
              icon: <Target size={18} />,
              color: 'info'
            }
          ]}
        />

        <div className={styles.bento}>
          <div className={styles.bentoCol1}>
            <div className={styles.profileCard}>
              <div className={styles.profileGlow}></div>
              <div className={styles.profileAvatar}>
                <img
                  src="https://api.dicebear.com/7.x/avataaars/svg?seed=Admin&backgroundColor=e5e5e5"
                  alt="Admin"
                  className={styles.profileImg}
                />
              </div>
              <h3 className={styles.profileName}>Admin StockMaster</h3>
              <p className={styles.profileVersion}>StockMaster Pro v2026</p>
              <span className={styles.profileBadge}>{t('dashboard.active')}</span>
            </div>

            <div className={styles.quickAccess}>
              <p className={styles.quickTitle}>{t('dashboard.quick_actions.title')}</p>

              <button onClick={() => handleNavigation('reports')} className={styles.quickItem}>
                <div className={styles.quickItemLeft}>
                  <PieChart size={16} className={styles.colorMuted} />
                  {t('dashboard.quick_actions.profitability')}
                </div>
                <ChevronRight size={16} className={styles.colorMuted} />
              </button>
              <button onClick={() => handleNavigation('clients')} className={styles.quickItem}>
                <div className={styles.quickItemLeft}>
                  <Users size={16} className={styles.colorMuted} />
                  {t('dashboard.quick_actions.clients')}
                </div>
                <ChevronRight size={16} className={styles.colorMuted} />
              </button>
              <button onClick={() => handleNavigation('settings')} className={styles.quickItem}>
                <div className={styles.quickItemLeft}>
                  <Settings size={16} className={styles.colorMuted} />
                  {t('dashboard.quick_actions.settings')}
                </div>
                <ChevronRight size={16} className={styles.colorMuted} />
              </button>
            </div>
          </div>

          <div className={styles.bentoCenter}>
            <div className={styles.chartsTop}>
              <div className={`${styles.card} ${styles.cardRevenue}`}>
                <button className={styles.cardActionBtn} onClick={() => handleNavigation('sales')}>
                   <ArrowUpRight size={14} />
                </button>
                <div>
                  <h3 className={styles.cardTitle}>{t('dashboard.revenue_accumulated')}</h3>
                  <div className={styles.revenueValue}>
                    <span className={styles.revenueAmount}>{formatPrice(stats.totalRevenue)}</span>
                    <span className={styles.revenueTag}>{t('common.summary')}</span>
                  </div>
                </div>
                <div className={styles.miniBars}>
                  {['L', 'M', 'X', 'J', 'V', 'S'].map((day, i) => (
                    <div key={i} className={styles.miniBarCol}>
                      {i === 4 && <div className={styles.todayLabel}>{t('dashboard.metrics.today')}</div>}
                      <div className={`${styles.miniBarWrapper} ${i === 4 ? styles.highlight : ''}`}>
                        <div
                          className={styles.miniBarLine}
                          style={{ '--height': `${[12, 28, 18, 35, 50, 14][i]}px` }}
                        ></div>
                        <div className={styles.barDotBottom}></div>
                      </div>
                      <span className={styles.barDayLabel}>{day}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`${styles.card} ${styles.cardDonut}`}>
                <button className={styles.cardActionBtn} onClick={() => handleNavigation('inventory')}>
                  <ArrowUpRight size={14} />
                </button>
                <h3 className={`${styles.cardTitle} ${styles.donutTitle}`}>{t('dashboard.metrics.ideal_stock')}</h3>

                <div className={styles.donutWrap}>
                  <svg className={styles.donutSvg} viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="6" strokeDasharray="2 4" strokeLinecap="round" />
                    <circle cx="50" cy="50" r="45" fill="none" stroke="var(--db-color-dark)" strokeWidth="6" strokeDasharray="283" strokeDashoffset={283 - (283 * stats.stockIdealPercent / 100)} strokeLinecap="round" />
                  </svg>
                  <div className={styles.donutCenter}>
                    <span className={styles.donutValue}>{stats.stockIdealPercent}%</span>
                    <span className={styles.donutLabel}>{t('dashboard.metrics.occupied')}</span>
                  </div>
                </div>

                <div className={styles.donutLegend}>
                  <div className={styles.donutLegendItem}>
                    <div className={`${styles.legendDot} ${styles.legendDotDark}`}></div> {t('dashboard.metrics.in_use')}
                  </div>
                  <div className={styles.donutLegendItem}>
                    <div className={`${styles.legendDot} ${styles.legendDotLight}`}></div> {t('dashboard.metrics.available')}
                  </div>
                </div>
              </div>
            </div>

            <div className={`${styles.card} ${styles.cardTrend}`}>
              <div className={styles.trendHeader}>
                <div>
                  <h3 className={styles.trendTitle}>{t('dashboard.trend_title')}</h3>
                  <p className={styles.trendSubtitle}>{t('dashboard.trend_subtitle')}</p>
                </div>
                <div className={styles.trendTabs}>
                  <span
                    className={`${styles.trendTab} ${chartMode === 'ventas' ? styles.trendTabActive : ''}`}
                    onClick={() => setChartMode('ventas')}
                  >
                    {t('dashboard.tabs.sales')}
                  </span>
                  <span
                    className={`${styles.trendTab} ${chartMode === 'stock' ? styles.trendTabActive : ''}`}
                    onClick={() => setChartMode('stock')}
                  >
                    {t('dashboard.tabs.stock')}
                  </span>
                </div>
              </div>

              <div className={styles.trendChart}>
                <div className={styles.trendYaxis}>
                  {chartPaths && chartPaths.yLabels.map((label, i) => (
                    <span key={i}>{label}</span>
                  ))}
                </div>

                <div className={styles.trendChartInner}>
                  <div className={styles.trendGuides}>
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className={styles.trendGuideLine}></div>
                    ))}
                  </div>

                  <div className={styles.trendSvgArea}>
                    {chartPaths && (
                      <svg viewBox={`0 0 ${chartPaths.W} ${chartPaths.H}`} preserveAspectRatio="none" className={styles.trendSvg}>
                        <defs>
                          <linearGradient id="dbChartGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--db-color-chart-gradient-start)" />
                            <stop offset="100%" stopColor="var(--db-color-chart-gradient-end)" />
                          </linearGradient>
                        </defs>
                        {chartPaths.peakPoint && chartPaths.peakPoint.y < chartPaths.H && (
                          <rect
                            x={chartPaths.peakPoint.x - 30}
                            y={0}
                            width={60}
                            height={chartPaths.H}
                            fill="var(--db-color-chart-highlight)"
                            rx="4"
                          />
                        )}
                        <path d={chartPaths.areaPath} fill="url(#dbChartGrad)" />
                        <path
                          d={chartPaths.secondaryLine}
                          fill="none"
                          stroke="var(--db-color-chart-stroke-secondary)"
                          strokeWidth="2.5"
                          strokeDasharray="8 6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d={chartPaths.primaryLine}
                          fill="none"
                          stroke="var(--db-color-chart-stroke)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {chartPaths.primaryPts && (
                          <circle
                            cx={chartPaths.primaryPts[chartPaths.peakIdx].x}
                            cy={chartPaths.primaryPts[chartPaths.peakIdx].y}
                            r={6}
                            fill="white"
                            stroke="var(--db-color-chart-stroke)"
                            strokeWidth="2.5"
                          />
                        )}
                      </svg>
                    )}

                    {chartPaths && chartPaths.peakPoint && (
                      <div
                        className={styles.trendTooltip}
                        style={{
                          '--left': `${(chartPaths.peakPoint.x / chartPaths.W) * 100}%`,
                          '--bottom': `calc(${100 - (chartPaths.peakPoint.y / chartPaths.H) * 100}% + 16px)`
                        }}
                      >
                        {chartPaths.peakFormatted}
                      </div>
                    )}
                  </div>

                  <div className={styles.trendXaxis}>
                    {stats.chartData.map((d, i) => (
                      <span key={i}>{d.name}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.trendLegend}>
                <div className={styles.trendLegendItem}>
                  <div className={styles.trendLegendLine}></div>
                  {t('dashboard.tabs.sales')}
                </div>
                <div className={styles.trendLegendItem}>
                  <div className={`${styles.trendLegendLine} ${styles.trendLegendLineDashed}`}></div>
                  {t('dashboard.tabs.stock')}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.bentoCol4}>
            <div className={`${styles.card} ${styles.cardStatus}`}>
              <div className={styles.statusTop}>
                <div>
                  <h3 className={styles.cardTitle}>{t('dashboard.alerts.inventory_status')}</h3>
                  <p className={styles.statusBadgeDanger}>{t('dashboard.alerts.critical_stock')}</p>
                </div>
              </div>

              <div className={styles.statusBarsVisual}>
                <div className={`${styles.statusBarSection} ${styles.statusBarSectionWide}`}>
                  <span className={styles.statusBarLabel}>{t('dashboard.alerts.healthy')} ({stats.healthyPercent}%)</span>
                  <div className={`${styles.statusBarFill} ${styles.statusBarDark}`}>{stats.healthyCount} Prod.</div>
                </div>
                <div className={`${styles.statusBarSection} ${styles.statusBarSectionNarrow}`}>
                  <span className={`${styles.statusBarLabel} ${styles.statusBarLabelDanger}`}>{t('dashboard.alerts.low')} ({stats.lowPercent}%)</span>
                  <div className={`${styles.statusBarFill} ${styles.statusBarDanger}`}>{stats.lowStockCount} Prod.</div>
                </div>
              </div>
            </div>

            <div className={styles.alertsCard}>
              <div className={styles.alertsGlow}></div>

              <div className={styles.alertsHeader}>
                <div className={styles.alertsHeaderLeft}>
                  <AlertTriangle size={20} strokeWidth={2.5} className={styles.colorDanger} />
                  <h3>{t('dashboard.alerts.title')}</h3>
                </div>
              </div>

              <div className={styles.alertsList}>
                {stats.lowStockProducts.map((p, i) => (
                  <div key={i} className={styles.alertItem}>
                    <div className={styles.alertIcon}>
                      <span>{p.stock}</span>
                    </div>
                    <div className={styles.alertInfo}>
                      <h4>{p.nombre}</h4>
                      <p>{t('inventory.status.low_stock')}</p>
                    </div>
                    <button onClick={() => handleNavigation('inventory')} className={styles.alertBtn}>
                      {t('dashboard.alerts.restock')}
                    </button>
                  </div>
                ))}

                <div className={styles.alertPlaceholder}>
                  <div className={styles.alertPlaceholderCircle}></div>
                  <div className={styles.alertPlaceholderLines}>
                    <div className={styles.placeholderLine1}></div>
                    <div className={styles.placeholderLine2}></div>
                  </div>
                </div>
              </div>

              <button onClick={() => handleNavigation('inventory')} className={styles.alertsManageBtn}>
                {t('dashboard.alerts.manage')} <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* KPI Gerencial Row */}
        <div className={styles.kpiRow}>
          {/* Ticket Promedio */}
          <div className={`${styles.card} ${styles.kpiCard}`}>
            <div className={styles.kpiCardHeader}>
              <div className={styles.kpiIcon} style={{ background: 'rgba(99,102,241,0.12)' }}>
                <Receipt size={18} style={{ color: '#6366f1' }} />
              </div>
              <span className={styles.kpiLabel}>Ticket Promedio</span>
            </div>
            <div className={styles.kpiValue}>{formatPrice(stats.avgTicket)}</div>
            <p className={styles.kpiDesc}>Gasto medio por transacción de venta</p>
          </div>

          {/* Punto de Reorden */}
          <div className={`${styles.card} ${styles.kpiCardWide}`}>
            <div className={styles.kpiCardHeader}>
              <div className={styles.kpiIcon} style={{ background: 'rgba(245,158,11,0.12)' }}>
                <RefreshCw size={18} style={{ color: '#f59e0b' }} />
              </div>
              <span className={styles.kpiLabel}>Punto de Reorden Crítico</span>
            </div>
            {stats.reorderProducts.length === 0 ? (
              <p className={styles.kpiDesc}>✓ Todos los productos tienen stock suficiente</p>
            ) : (
              <div className={styles.reorderList}>
                {stats.reorderProducts.map(p => (
                  <div key={p.id} className={styles.reorderItem}>
                    <div className={styles.reorderInfo}>
                      <span className={styles.reorderName}>{p.nombre}</span>
                      <span className={styles.reorderSku}>{p.sku}</span>
                    </div>
                    <div className={styles.reorderMeta}>
                      <span className={styles.reorderStock}>Stock: {p.stock}</span>
                      <span className={styles.reorderPoint}>Reorden: {p.reorderPoint}</span>
                    </div>
                    <div className={styles.reorderBar}>
                      <div
                        className={styles.reorderBarFill}
                        style={{ width: `${Math.min(100, (p.stock / p.reorderPoint) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tesorería Quick */}
          <div className={`${styles.card} ${styles.kpiCard}`}>
            <div className={styles.kpiCardHeader}>
              <div className={styles.kpiIcon} style={{ background: 'rgba(16,185,129,0.12)' }}>
                <Landmark size={18} style={{ color: '#10b981' }} />
              </div>
              <span className={styles.kpiLabel}>Módulos Activos</span>
            </div>
            <div className={styles.kpiValue} style={{ fontSize: '2.2rem' }}>21</div>
            <p className={styles.kpiDesc}>Módulos funcionales operativos en el sistema</p>
          </div>
        </div>
      </div>

      {/* Leaderboard de Vendedores */}
      <div style={{ padding: '0 0 8px' }}>
        <LeaderboardWidget />
      </div>

      {/* AI Prediction Widget */}
      <PredictionWidget />
    </div>
  );
};

export default MainDashboard;