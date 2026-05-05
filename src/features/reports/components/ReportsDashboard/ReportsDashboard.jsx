import { useState, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, Package, Users, ShoppingCart,
  ArrowUpRight, ArrowDownRight, Download, Calendar, ChevronDown,
  Search, FileText, Truck, Activity, PieChart, Briefcase,
  LayoutDashboard, ClipboardList, Ship, RefreshCcw, AlertTriangle,
  ChevronsUpDown, Check, ExternalLink
} from 'lucide-react';
import { formatPrice, formatDateLong } from '@/utils/formatters.js';
import { useReportsQuery } from '@/features/reports/services/useReports.js';
import { useProductsQuery } from '@/features/inventory/services/useProducts.js';
import { useSalesQuery } from '@/features/sales/services/useSales.js';
import { usePurchasesQuery } from '@/features/purchases/services/usePurchases.js';
import { Loader2, ClipboardList as AuditIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuditQuery } from '@/features/reports/services/useAudit.js';
import { SyncIndicator, LoadingOverlay } from '@/components/shared';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart as RePieChart, Pie, LineChart, Line, Area, AreaChart
} from 'recharts';
import { PDFDownloadLink } from '@react-pdf/renderer';
import ReportPDF from '@/features/reports/components/ReportPDF';
import { exportToExcel } from '@/utils/exportUtils.js';
import styles from './ReportsDashboard.module.css';

const ReportsDashboard = () => {
  const { t, i18n } = useTranslation();
  // Lazy load data via React Query
  const { data: reportData, isLoading, isFetching } = useReportsQuery();
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const { data: salesData } = useSalesQuery();
  const { data: purchasesData } = usePurchasesQuery();
  const { data: auditData } = useAuditQuery({ limit: 10 });

  const [timeRange, setTimeRange] = useState('6M');
  const [chartMode, setChartMode] = useState('ingresos');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Get data from queries
  const products = productsData?.data || [];
  const sales = salesData?.sales || salesData || [];
  const purchases = purchasesData?.purchases || purchasesData || [];
  const auditLogs = auditData?.logs || [];

  const MONTH_KEYS = useMemo(() => [
    'month_0', 'month_1', 'month_2', 'month_3', 'month_4', 'month_5',
    'month_6', 'month_7', 'month_8', 'month_9', 'month_10', 'month_11'
  ], []);

  const {
    overview,
    categoryDistribution: rawDistribution,
    topClients,
    trends: rawTrends,
    inventoryHealth,
    topSellingProducts,
    topSuppliers,
    salesByPaymentMethod
  } = reportData || {};

  const trends = useMemo(() => {
    const rawTrendsArr = Array.isArray(rawTrends) ? rawTrends : [];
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

  const categoryDistribution = useMemo(() => Array.isArray(rawDistribution) ? rawDistribution : [], [rawDistribution]);

  const totalSales = overview?.totalSales || 0;
  const totalPurchases = overview?.totalPurchases || 0;
  const profitMargin = overview?.profitMargin || 0;
  const inventoryValue = overview?.inventoryValue || 0;
  const revenueGrowth = overview?.revenueGrowth || 0;
  const avgTicket = overview?.avgOrderValue || 0;

  const totalCatValue = categoryDistribution.reduce((a, c) => a + (c?.value || 0), 0);

  const filteredTopProducts = useMemo(() => {
    const topProdArr = Array.isArray(topSellingProducts) ? topSellingProducts : [];
    return topProdArr.filter(p =>
      p?.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 5);
  }, [topSellingProducts, searchTerm]);

  const recentSales = useMemo(() => {
    const salesArr = Array.isArray(sales) ? sales : [];
    if (salesArr.length === 0) return [];
    return [...salesArr]
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
      .slice(0, 5);
  }, [sales]);

  const lowStockCount = Array.isArray(inventoryHealth) ? inventoryHealth.length : 0;
  const productsArr = Array.isArray(products) ? products : [];
  const healthyCount = (productsArr.length || 0) - lowStockCount;
  const lowStockPct = productsArr.length > 0 ? Math.round((lowStockCount / productsArr.length) * 100) : 0;

  const barScale = (pct) => Math.max(64, Math.min(256, (pct / 100) * 256));

  const reportKPIs = useMemo(() => {
    if (!overview) return [];
    return [
      { label: t('reports.kpi.total_sales'), value: formatPrice(overview.totalSales) },
      { label: t('reports.kpi.profit_margin'), value: `${overview.profitMargin}%` },
      { label: t('reports.kpi.inventory_value'), value: formatPrice(overview.inventoryValue) }
    ];
  }, [overview, t]);

  const pdfConfig = useMemo(() => {
    const data = trends.map(tData => ({
      name: t(`common.months.${tData.mes_key}`, { defaultValue: tData.mes }),
      value: formatPrice(chartMode === 'ingresos' ? tData.sales : tData.purchases)
    }));
    const columns = [
      { label: t('exports.labels.detail'), key: 'name', width: '60%' },
      { label: t('exports.labels.value'), key: 'value', width: '40%' }
    ];
    return { data, columns, title: t('reports.title') };
  }, [trends, chartMode, t]);

  const handleExcelExport = () => {
    const data = trends.map(tData => ({
      [t('exports.columns.month')]: t(`common.months.${tData.mes_key}`, { defaultValue: tData.mes }),
      [t('exports.columns.sales')]: tData.sales,
      [t('exports.columns.purchases')]: tData.purchases
    }));
    exportToExcel(data, t('exports.filenames.overview'), t('reports.tabs.general'));
  };

  const DONUT_COLORS = ['#FBBF24', '#2C2C2C', '#94a3b8', '#10B981', '#f59e0b', '#6366f1'];

  const today = new Date();
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - today.getDay() + i);
    return { day: dayNames[i], num: d.getDate(), isToday: d.toDateString() === today.toDateString() };
  });

  const getPaymentStatus = (idx) => {
    const statuses = ['ftui-status--success', 'ftui-status--danger', 'ftui-status--pending'];
    const labels = [t('reports.trends.income'), t('reports.trends.expenses'), t('common.labels.status_labels.pending', { defaultValue: 'Pendiente' })];
    return { cls: statuses[idx % 3], label: labels[idx % 3] };
  };

  return (
    <div className={`${styles.rptPage} ${styles.animateIn}`}>
      <SyncIndicator isFetching={isFetching} hasData={reportData !== null} />

      <h1 className="ftui-heading">{t('reports.title')}</h1>

      <div className="ftui-topbar">
        <div className="ftui-bars">
          <div className="ftui-bar-col">
            <span className="ftui-bar-label">{t('reports.tabs.sales')}</span>
            <div className={`ftui-bar ftui-bar--dark ${styles.rptBar}`} style={{ '--bar-width': '80px' }}>
              <span>{Math.round(parseFloat(revenueGrowth))}%</span>
            </div>
          </div>
          <div className="ftui-bar-col">
            <span className="ftui-bar-label">{t('reports.tabs.purchases')}</span>
            <div className={`ftui-bar ftui-bar--accent ${styles.rptBar}`} style={{ '--bar-width': `${barScale(Math.abs(profitMargin))}px` }}>
              <span>{profitMargin}%</span>
            </div>
          </div>
          <div className="ftui-bar-col">
            <span className="ftui-bar-label">{t('reports.time_ranges.6M')}</span>
            <div className={`ftui-bar ftui-bar--hatch ${styles.rptBar}`} style={{ '--bar-width': `${barScale(15)}px` }}>
              <span>15%</span>
            </div>
          </div>
          <div className="ftui-bar-col">
            <span className="ftui-bar-label">{t('reports.bi.margin')}</span>
            <div className={`ftui-bar ftui-bar--outline ${styles.rptBar}`} style={{ '--bar-width': '64px' }}>
              <span>5%</span>
            </div>
          </div>
        </div>

        <div className={styles.rptKpiRow}>
          <div className={styles.rptKpiCounter}>
            <span className={styles.rptKpiValue}>{products?.length || 0}</span>
            <span className={styles.rptKpiLabel}>{t('sidebar.inventory')}</span>
          </div>

          <div className={styles.rptKpiCounter}>
            <span className={styles.rptKpiValue}>{sales?.length || 0}</span>
            <span className={styles.rptKpiLabel}>{t('reports.tabs.sales')}</span>
          </div>

          <div className={styles.rptKpiCounter}>
            <span className={styles.rptKpiValue}>{purchases?.length || 0}</span>
            <span className={styles.rptKpiLabel}>{t('reports.tabs.purchases')}</span>
          </div>
        </div>
      </div>

      <div className={styles.rptBento}>
        <LoadingOverlay isLoading={isLoading} hasData={reportData !== null} />

        <div className={`${styles.rptCard} ${styles.rptCardSchedule}`}>
          <div className={styles.rptCardHead}>
            <span className={styles.rptCardTitle}>{t('reports.bi.recent_activity')}</span>
            <div className={styles.rptCardBadges}>
              <span className="ftui-status-pill ftui-status--success">
                <AuditIcon size={12} />
                {auditLogs.length} Logs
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
            )) : recentSales.length > 0 ? recentSales.map((sale, idx) => (
              <div key={sale.id} className={`${styles.rptEvent} ${idx === 0 ? styles.rptEventHighlight : ''}`}>
                <div className={styles.rptEventTime}>
                  <span className={styles.rptEventHour}>{sale.fecha?.split(' ')[1]?.substring(0, 5) || '--:--'}</span>
                </div>
                <div className={styles.rptEventBody}>
                  <span className={styles.rptEventTitle}>
                    {sale.clienteNombre || t('exports.labels.final_consumer')}
                  </span>
                  <span className={styles.rptEventSub}>{formatPrice(sale.total)}</span>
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

        <div className={`${styles.rptCard} ${styles.rptCardTable}`}>
          <div className={styles.rptCardHead}>
            <span className={styles.rptCardTitle}>{t('reports.kpi.total_sales')}</span>
            <div className={`${styles.rptCardSearch} h-shadow-ui`}>
              <Search size={14} className={styles.rptCardSearchIcon} />
              <input
                type="text"
                placeholder={t('common.labels.search_placeholder')}
                className={styles.rptCardSearchInput}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.rptMiniTable}>
            <div className={styles.rptMiniThead}>
              <span></span>
              <span>{t('common.labels.name')}</span>
              <span>{t('common.labels.category')}</span>
              <span>{t('reports.bi.avg_ticket')}</span>
              <span>{t('common.labels.status')}</span>
            </div>
            {filteredTopProducts.map((prod, idx) => {
              const status = getPaymentStatus(idx);
              return (
                <div key={prod.id || idx} className={styles.rptMiniRow}>
                  <div className={`ftui-checkbox ${idx === 1 ? 'ftui-checkbox--checked' : ''}`}>
                    {idx === 1 && <Check size={10} strokeWidth={3} />}
                  </div>
                  <div className={styles.rptMiniName}>
                    <div className={styles.rptMiniAvatar}>{prod.nombre?.charAt(0)}</div>
                    <span>{prod.nombre}</span>
                  </div>
                  <span className={styles.rptMiniCell}>{prod.categoria || '—'}</span>
                  <span className={`${styles.rptMiniCell} ${styles.rptMiniCellBold}`}>{formatPrice(prod.total || prod.precio || 0)}</span>
                  <span className={`ftui-status-pill ${status.cls}`}>
                    <div className="ftui-status-dot" />
                    {status.label}
                  </span>
                </div>
              );
            })}
            {filteredTopProducts.length === 0 && (
              <div className={styles.rptEmptyMini}>
                <Package size={24} className={styles.fadedIcon} />
                <span>{t('reports.trends.no_data')}</span>
              </div>
            )}
          </div>
        </div>

        <div className={`${styles.rptCard} ${styles.rptCardHealth}`}>
          <div className={styles.rptCardHead}>
            <span className={styles.rptCardTitle}>{t('reports.inventory_health.title')}</span>
            <button className={`${styles.rptCardIconBtn} h-shadow-ui`}><ExternalLink size={14} /></button>
          </div>

          <div className={styles.rptHealthNums}>
            <div className={styles.rptHealthStat}>
              <span className={styles.rptHealthBig}>{healthyCount}</span>
              <ArrowUpRight size={18} className={`${styles.rptHealthArrow} ${styles.rptHealthArrowUp}`} />
            </div>
            <div className={styles.rptHealthStat}>
              <span className={styles.rptHealthBig}>{lowStockCount}</span>
              <ArrowDownRight size={18} className={`${styles.rptHealthArrow} ${styles.rptHealthArrowDown}`} />
            </div>
          </div>

          <div className={styles.rptDotGrid}>
            {Array.from({ length: 28 }).map((_, i) => (
              <div
                key={i}
                className={`${styles.rptDot} ${i < healthyCount ? styles.rptDotActive : styles.rptDotMuted}`}
              />
            ))}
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
            <div className={styles.rptChartControls}>
              <div className={styles.rptTimeTabs}>
                {['1M', '3M', '6M', '1Y'].map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`${styles.rptTimeTab} h-shadow-ui ${timeRange === range ? styles.rptTimeTabActive : ''}`}
                  >
                    {t(`reports.time_ranges.${range}`)}
                  </button>
                ))}
              </div>
              <button className={`${styles.rptCardIconBtn} h-shadow-ui`}><ExternalLink size={14} /></button>
            </div>
          </div>

          <div className={styles.rptChartBody}>
            {trends?.length > 0 ? (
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
                        const catKey = payload[0].payload.name?.toLowerCase() || '';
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
                  <span className={`${styles.rptDonutLegendDot} ${styles.donutDot}`} style={{ '--dot-color': DONUT_COLORS[idx] }} />
                  <span className={styles.rptDonutLegendLabel}>
                    {t(`categories.${catKey}`, { defaultValue: cat.name })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${styles.rptCard} ${styles.rptCardActions}`}>
          <div className={styles.rptActionsWrap}>
            <button className="ftui-pill h-shadow-ui" onClick={handleExcelExport}>
              <Download size={14} />
              {t('common.export_excel')}
            </button>

            <PDFDownloadLink
              document={
                <ReportPDF
                  title={pdfConfig.title}
                  data={pdfConfig.data}
                  columns={pdfConfig.columns}
                  kpis={reportKPIs}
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
                <button className={`ftui-pill ${styles.rptPillDark} h-shadow-ui`} disabled={loading}>
                  {loading ? <Loader2 size={14} className={styles.rptSpin} /> : <FileText size={14} />}
                  {loading ? t('common.preparing') : t('common.export_pdf')}
                </button>
              )}
            </PDFDownloadLink>

          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsDashboard;