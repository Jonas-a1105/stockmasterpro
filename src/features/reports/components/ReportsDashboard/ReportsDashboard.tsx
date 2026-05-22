import { useState, useMemo } from 'react';
import {
  TrendingUp, DollarSign, Package, Activity, PieChart,
  FileText, ExternalLink, RefreshCw
} from 'lucide-react';
import { formatPrice } from '@/utils/formatters';
import { useReportsQuery } from '@/features/reports/services/useReports';
import { useProductsQuery } from '@/features/inventory/services/useProducts';
import { useSalesQuery } from '@/features/sales/services/useSales';
import { usePurchasesQuery } from '@/features/purchases/services/usePurchases';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuditQuery } from '@/features/reports/services/useAudit';
import { SyncIndicator, LoadingOverlay, StatsBar, Select } from '@/components/shared';
import {
  AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart as RePieChart, Pie, Cell
} from 'recharts';
import { PDFDownloadLink } from '@react-pdf/renderer';
import ReportPDF from '@/features/reports/components/ReportPDF/ReportPDF';
import { exportToExcel } from '@/utils/exportUtils';
import styles from './ReportsDashboard.module.css';

interface Overview {
  totalSales: number;
  totalPurchases: number;
  profitMargin: number;
  inventoryValue: number;
  revenueGrowth: number;
  avgOrderValue: number;
}

interface CategoryDistribution {
  name: string;
  value: number;
}

interface Trend {
  mes_key: string;
  mes: string;
  sales: number;
  purchases: number;
}

interface AuditLog {
  id: string;
  fecha: string;
  accion: string;
  entidad: string;
  usuario?: string;
  detalles?: string;
}

interface ReportData {
  overview?: Overview;
  categoryDistribution?: CategoryDistribution[];
  topClients?: unknown[];
  trends?: Trend[];
  inventoryHealth?: unknown[];
  topSellingProducts?: Array<{ id?: string | number; nombre?: string; total?: number; precio?: number; categoria?: string }>;
  topSuppliers?: unknown[];
  salesByPaymentMethod?: unknown[];
}

const ReportsDashboard = () => {
  const { t, i18n } = useTranslation();
  const { data: reportData, isLoading, isFetching } = useReportsQuery();
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const { data: salesData } = useSalesQuery();
  const { data: purchasesData } = usePurchasesQuery();
  const { data: auditData } = useAuditQuery({ limit: 10 });

  const [timeRange, setTimeRange] = useState('6M');
  const [chartMode] = useState('ingresos');
  const [selectedMonth, setSelectedMonth] = useState('all');

  const products = productsData?.data || [];
  const sales = salesData?.sales || salesData || [];
  const purchases = purchasesData?.purchases || purchasesData || [];
  const auditLogs = (auditData as { logs?: AuditLog[] })?.logs || [];

  const MONTH_KEYS = useMemo(() => [
    'month_0', 'month_1', 'month_2', 'month_3', 'month_4', 'month_5',
    'month_6', 'month_7', 'month_8', 'month_9', 'month_10', 'month_11'
  ], []);

  const data = reportData as ReportData | undefined;

  const {
    overview,
    categoryDistribution: rawDistribution,
    trends: rawTrends,
    inventoryHealth,
    topSellingProducts
  } = data || {};

  const trends = useMemo(() => {
    const rawTrendsArr = (rawTrends || []) as Trend[];
    if (rawTrendsArr.length === 0) return [];
    let items = [...rawTrendsArr];
    if (selectedMonth !== 'all') {
      const monthIndex = parseInt(selectedMonth.split('_')[1]);
      items = items.filter(t => t && t.mes_key && parseInt(t.mes_key.split('_')[1]) === monthIndex);
    }
    if (timeRange === '1M') return items.slice(-1);
    if (timeRange === '3M') return items.slice(-3);
    if (timeRange === '6M') return items.slice(-6);
    return items;
  }, [rawTrends, timeRange, selectedMonth]);

  const categoryDistribution = useMemo(() => (rawDistribution || []) as CategoryDistribution[], [rawDistribution]);

  const lowStockCount = Array.isArray(inventoryHealth) ? inventoryHealth.length : 0;
  const productsArr = Array.isArray(products) ? products : [];
  const healthyCount = (productsArr.length || 0) - lowStockCount;
  const totalCatValue = categoryDistribution.reduce((a, c) => a + (c?.value || 0), 0);

  const profitMargin = overview?.profitMargin || 0;
  const stockRotation = overview?.revenueGrowth ? (overview.revenueGrowth / 10).toFixed(1) : '0.0';
  const restockInvestment = overview?.totalPurchases || 0;

  const stats = useMemo(() => [
    {
      label: t('reports.kpi.total_sales'),
      value: formatPrice(overview?.totalSales || 0),
      icon: <DollarSign size={18} />,
      color: 'success'
    },
    {
      label: t('reports.kpi.profit_margin'),
      value: `${overview?.profitMargin || 0}%`,
      icon: <TrendingUp size={18} />,
      color: 'info'
    },
    {
      label: t('reports.kpi.inventory_value'),
      value: formatPrice(overview?.inventoryValue || 0),
      icon: <Package size={18} />,
      color: 'warning'
    },
    {
      label: t('reports.bi.avg_ticket'),
      value: formatPrice(overview?.avgOrderValue || 0),
      icon: <Activity size={18} />,
      color: 'info'
    }
  ], [overview, t]);

  const pdfConfig = useMemo(() => {
    const chartData = trends.map(tData => ({
      name: t(`common.months.${tData.mes_key}`, { defaultValue: tData.mes }),
      value: formatPrice(chartMode === 'ingresos' ? tData.sales : tData.purchases)
    }));
    const columns = [
      { label: t('exports.labels.detail'), key: 'name', width: '60%' },
      { label: t('exports.labels.value'), key: 'value', width: '40%' }
    ];
    return { data: chartData, columns, title: t('reports.title') };
  }, [trends, chartMode, t]);

  const handleExcelExport = () => {
    const exportData = trends.map(tData => ({
      [t('exports.columns.month')]: t(`common.months.${tData.mes_key}`, { defaultValue: tData.mes }),
      [t('exports.columns.sales')]: tData.sales,
      [t('exports.columns.purchases')]: tData.purchases
    }));
    exportToExcel(exportData, t('exports.filenames.overview'), t('reports.tabs.general'));
  };

  const DONUT_COLORS = ['#FBBF24', '#2C2C2C', '#94a3b8', '#10B981', '#f59e0b', '#6366f1'];

  const today = new Date();
  const dayNames = (t('days_short', { returnObjects: true }) || ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']) as string[];
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - today.getDay() + i);
    return { day: dayNames[i], num: d.getDate(), isToday: d.toDateString() === today.toDateString() };
  });

  return (
    <div className={`${styles.rptPage} ${styles.animateIn}`}>
      <SyncIndicator isFetching={isFetching} hasData={reportData !== null} />

      <div className={styles.rptHeader}>
        <div className={styles.rptHeaderInner}>
          <h1 className={styles.rptTitle}>
            <PieChart size={18} />
            {t('reports.dashboard.title')}
          </h1>
          <p className={styles.rptSubtitle}>{t('reports.dashboard.subtitle', 'Desglose avanzado de rentabilidad y rendimiento financiero de la sucursal.')}</p>
        </div>
        <div className={styles.rptHeaderActions}>
          <button
            className={`${styles.auditNavBtn} ftui-pill h-shadow-ui`}
            onClick={() => window.location.href = '#/audit'}
          >
            <Activity size={14} />
            {t('reports.nav.audit', 'Ver Auditoría')}
          </button>

          <button className={`${styles.exportBtn} ftui-pill h-shadow-ui`} onClick={handleExcelExport}>
            <RefreshCw size={14} />
            {t('common.export_excel')}
          </button>

          <PDFDownloadLink
            document={
              <ReportPDF
                title={pdfConfig.title}
                data={pdfConfig.data}
                columns={pdfConfig.columns}
                kpis={stats}
                currentDate={new Date().toLocaleDateString(i18n.language, {
                  day: '2-digit', month: 'long', year: 'numeric',
                  hour: '2-digit', minute: '2-digit'
                })}
                footerText={t('reports.pdf_footer')}
                pageLabel={t('reports.pdf_page_label')}
                ofLabel={t('reports.pdf_of_label')}
                detailLabel={t('exports.labels.detail')}
              />
            }
            fileName={`${t('reports.pdf_filename_prefix')}-${new Date().getTime()}.pdf`}
          >
            {({ loading }) => (
              <button className={`${styles.exportBtnDark} ftui-pill h-shadow-ui`} disabled={loading}>
                {loading ? <Loader2 size={14} className={styles.rptSpin} /> : <FileText size={14} />}
                {loading ? t('common.preparing') : t('common.export_pdf')}
              </button>
            )}
          </PDFDownloadLink>
        </div>
      </div>

      <StatsBar stats={stats} />

      <div className={styles.filterBar}>
        <div className={styles.rptTimeTabs}>
          {['1M', '3M', '6M', '1Y'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`${styles.rptTimeTab} ${timeRange === range ? styles.rptTimeTabActive : ''}`}
            >
              {t(`reports.time_ranges.${range}`)}
            </button>
          ))}
        </div>

        <Select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className={styles.rptMonthFilter}
          options={[
            { value: 'all', label: t('common.labels.all_months') },
            ...MONTH_KEYS.map((key) => ({
              value: key,
              label: t(`common.months.${key}`)
            }))
          ]}
          icon={Activity}
        />
      </div>

      <div className={styles.rptBento}>
        <LoadingOverlay isLoading={isLoading} hasData={reportData !== null} />

        <div className={`${styles.rptCard} ${styles.rptCardSchedule}`}>
          <div className={styles.rptCardHead}>
            <span className={styles.rptCardTitle}>{t('reports.bi.recent_activity')}</span>
            <div className={styles.rptCardBadges}>
              <span className="ftui-status-pill ftui-status--success">
                {auditLogs.length} {t('common.labels.logs', { defaultValue: 'Logs' })}
              </span>
            </div>
          </div>

          <div className={styles.rptCalendarStrip}>
            {weekDays.map((d, i) => (
              <div key={i} className={`${styles.rptCalDay} ${d.isToday ? styles.rptCalDayToday : ''}`}>
                <span className={styles.rptCalDayName}>{d.day}</span>
                <span className={styles.rptCalDayNum}>{d.num}</span>
              </div>
            ))}
          </div>

          <div className={styles.rptEvents}>
            {auditLogs.length > 0 ? auditLogs.map((log, idx) => (
              <div key={log.id} className={`${styles.rptEvent} ${idx === 0 ? styles.rptEventHighlight : ''}`}>
                <div className={styles.rptEventTime}>
                  <span className={styles.rptEventHour}>
                    {new Date(log.fecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className={styles.rptEventBody}>
                  <span className={styles.rptEventTitle}>
                    {log.accion} - {log.entidad}
                  </span>
                  <span className={styles.rptEventSub}>
                    {log.usuario || 'Sistema'} • {log.detalles?.substring(0, 40)}{log.detalles?.length > 40 ? '...' : ''}
                  </span>
                </div>
              </div>
            )) : (
              <div className={styles.rptEmptyMini}>
                <Activity size={24} className={styles.fadedIcon} />
                <span>{t('reports.trends.no_data')}</span>
              </div>
            )}
          </div>
        </div>

        <div className={`${styles.rptCard} ${styles.rptCardChart}`}>
          <div className={styles.rptCardHead}>
            <div className={styles.rptChartTitleWrap}>
              <span className={styles.rptCardTitle}>{t('reports.trends.title')}</span>
              <div className={styles.rptChartLegend}>
                <span className={`${styles.rptLegendDot} ${styles.rptLegendDotAccent}`} />
                <span className={styles.rptLegendLabel}>{t('reports.trends.income')}</span>
                <span className={`${styles.rptLegendDot} ${styles.rptLegendDotDark}`} />
                <span className={styles.rptLegendLabel}>{t('reports.trends.expenses')}</span>
              </div>
            </div>
            <button className={`${styles.rptCardIconBtn} h-shadow-ui`}><ExternalLink size={14} /></button>
          </div>

          <div className={styles.rptChartBody}>
            {trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FBBF24" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#FBBF24" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradPurch" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2C2C2C" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#2C2C2C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                  <XAxis
                    dataKey="mes_key"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'rgba(0,0,0,0.35)', fontSize: 10, fontWeight: 600 }}
                    tickFormatter={(value) => t(`common.months.${value}`)}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'rgba(0,0,0,0.25)', fontSize: 10 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className={styles.rptTooltip}>
                            <p className={styles.rptTooltipLabel}>
                              {t(`common.months.${payload[0].payload.mes_key}`)}
                            </p>
                            {payload.map((p, i) => (
                              <p key={i} className={styles.rptTooltipValue}>
                                {p.name === 'sales' ? '● ' : '○ '}{formatPrice(p.value)}
                              </p>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#FBBF24"
                    strokeWidth={2.5}
                    fill="url(#gradSales)"
                    dot={{ r: 4, fill: '#FBBF24', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 6, fill: '#FBBF24', strokeWidth: 2, stroke: '#fff' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="purchases"
                    stroke="#2C2C2C"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                    fill="url(#gradPurch)"
                    dot={{ r: 3, fill: '#2C2C2C', strokeWidth: 1.5, stroke: '#fff' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className={`${styles.rptEmptyMini} ${styles.h100}`}>
                <Activity size={32} className={styles.fadedIconSm} />
                <span>{t('reports.trends.no_data')}</span>
              </div>
            )}
          </div>
        </div>

        <div className={`${styles.rptCard} ${styles.rptCardDonut}`}>
          <span className={styles.rptCardTitle}>{t('reports.distribution.title')}</span>

          <div className={styles.rptDonutWrap}>
            {categoryDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <RePieChart>
                  <Pie
                    data={categoryDistribution}
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const catKey = (payload[0].payload.name as string)?.toLowerCase() || '';
                        return (
                          <div className={styles.rptTooltip}>
                            <p className={styles.rptTooltipLabel}>{t(`categories.${catKey}`, { defaultValue: payload[0].name })}</p>
                            <p className={styles.rptTooltipValue}>{formatPrice(payload[0].value)}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className={`${styles.rptEmptyMini} ${styles.h180}`}>
                <PieChart size={28} className={styles.fadedIconSm} />
              </div>
            )}

            <div className={styles.rptDonutCenter}>
              <span className={styles.rptDonutTotal}>{products?.length || 0}</span>
              <span className={styles.rptDonutSub}>{t('common.labels.total')}</span>
            </div>
          </div>

          <div className={styles.rptDonutLegend}>
            {categoryDistribution.slice(0, 3).map((cat, idx) => {
              const pct = totalCatValue > 0 ? Math.round((cat.value / totalCatValue) * 100) : 0;
              const catKey = cat.name?.toLowerCase() || '';
              return (
                <div key={idx} className={styles.rptDonutLegendItem}>
                  <span>{pct}%</span>
                  <span className={`${styles.rptDonutLegendDot} ${styles.donutDot}`} style={{ '--dot-color': DONUT_COLORS[idx] } as React.CSSProperties} />
                  <span className={styles.rptDonutLegendLabel}>
                    {t(`categories.${catKey}`, { defaultValue: cat.name })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${styles.rptCard} ${styles.rptCardKpiGrid}`}>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <h4 className={styles.kpiLabel}>{t('reports.kpi.profit_margin', 'Margen de Ganancia')}</h4>
              <div className={styles.kpiValueRow}>
                <span className={styles.kpiValueEm}>{profitMargin}%</span>
                <span className={styles.kpiBadgeSuccess}>+1.2%</span>
              </div>
              <p className={styles.kpiDesc}>{t('reports.kpi.profit_margin_desc', 'Consistente en autopartes y fluidos premium durante este trimestre.')}</p>
            </div>

            <div className={styles.kpiCard}>
              <h4 className={styles.kpiLabel}>{t('reports.kpi.stock_rotation', 'Rotación de Stock')}</h4>
              <div className={styles.kpiValueRow}>
                <span className={styles.kpiValueBrand}>{stockRotation}x</span>
                <span className={styles.kpiBadgeMuted}>{t('reports.kpi.per_year', 'Veces al año')}</span>
              </div>
              <p className={styles.kpiDesc}>{t('reports.kpi.stock_rotation_desc', 'La velocidad de reordenamiento mantiene un flujo de caja óptimo.')}</p>
            </div>

            <div className={styles.kpiCard}>
              <h4 className={styles.kpiLabel}>{t('reports.kpi.restock_investment', 'Inversión en Reabastecimiento')}</h4>
              <div className={styles.kpiValueRow}>
                <span className={styles.kpiValueDark}>{formatPrice(restockInvestment)}</span>
                <span className={styles.kpiBadgeMuted}>{t('reports.kpi.monthly', 'Mensual')}</span>
              </div>
              <p className={styles.kpiDesc}>{t('reports.kpi.restock_investment_desc', 'Capital asignado y ejecutado para las compras de seguridad automatizadas.')}</p>
            </div>
          </div>

          <div className={styles.distSection}>
            <h4 className={styles.distTitle}>{t('reports.distribution.financial', 'Distribución Financiera del Almacén')}</h4>
            <div className={styles.distGrid}>
              {categoryDistribution.length > 0 ? categoryDistribution.slice(0, 4).map((cat, idx) => {
                const pct = totalCatValue > 0 ? Math.round((cat.value / totalCatValue) * 100) : 0;
                const catKey = cat.name?.toLowerCase() || '';
                return (
                  <div key={idx} className={styles.distItem}>
                    <span className={styles.distLabel}>{t(`categories.${catKey}`, { defaultValue: cat.name })}</span>
                    <span className={styles.distValue}>{pct}% ({formatPrice(cat.value)})</span>
                  </div>
                );
              }) : (
                <>
                  <div className={styles.distItem}>
                    <span className={styles.distLabel}>Autopartes</span>
                    <span className={styles.distValue}>65% ($80,925)</span>
                  </div>
                  <div className={styles.distItem}>
                    <span className={styles.distLabel}>Fluidos y Aceites</span>
                    <span className={styles.distValue}>20% ($24,900)</span>
                  </div>
                  <div className={styles.distItem}>
                    <span className={styles.distLabel}>Accesorios</span>
                    <span className={styles.distValue}>10% ($12,450)</span>
                  </div>
                  <div className={styles.distItem}>
                    <span className={styles.distLabel}>Otros Módulos</span>
                    <span className={styles.distValue}>5% ($6,225)</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsDashboard;
