import {
  BarChart3, TrendingUp, TrendingDown, DollarSign, Package,
  Users, ShoppingCart, ArrowUpRight, ArrowDownRight, Filter,
  Download, Calendar, ChevronRight, Activity, PieChart, Briefcase,
  LayoutDashboard, ClipboardList, CreditCard, Ship, ChevronDown,
  Search, Printer, FileText, Truck, AlertTriangle, Layers, RefreshCcw,
  Info, Clock
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useStore } from '../store/useStore.js';
import { formatPrice, formatPriceVES, formatDateLong } from '../utils/formatters.js';
import { Button } from './ui/Button.jsx';

const MonthMap = {
  'Enero': '01', 'Febrero': '02', 'Marzo': '03', 'Abril': '04',
  'Mayo': '05', 'Junio': '06', 'Julio': '07', 'Agosto': '08',
  'Septiembre': '09', 'Octubre': '10', 'Noviembre': '11', 'Diciembre': '12'
};

const StatCard = ({ title, value, icon: Icon, color = 'blue', subtitle, trend, trendValue, dark = false }) => {
  const colors = {
    blue: dark ? 'bg-blue-500/10 text-blue-400 group-hover:bg-blue-500 group-hover:text-[#0f1115]' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
    emerald: dark ? 'bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-[#0f1115]' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
    amber: dark ? 'bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-[#0f1115]' : 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
    rose: dark ? 'bg-rose-500/10 text-rose-400 group-hover:bg-rose-500 group-hover:text-[#0f1115]' : 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
    indigo: dark ? 'bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-[#0f1115]' : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
  };

  return (
    <div className={`${dark ? 'bg-[#0f1115] border-white/5 shadow-2xl' : 'bg-white border-slate-200 shadow-sm'} p-6 rounded-system-card border hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-default font-['Segoe_UI'] relative overflow-hidden`}>
      {dark && <div className="absolute -right-4 -top-4 w-24 h-24 bg-brand/5 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />}

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`w-12 h-12 rounded-system-card flex items-center justify-center transition-all duration-300 ${colors[color] || colors.blue}`}>
          <Icon size={24} />
        </div>
        <div className="flex flex-col items-end">
          <span className={`matte-label ${dark ? 'text-white/20' : 'text-slate-400'} block mb-0.5`}>Estado</span>
          {trend && (
            <div className={`flex items-center gap-1 ${trend === 'up' ? 'text-emerald-500' : 'text-rose-500'} matte-label mt-1`}>
              {trend === 'up' ? <TrendingUp size={10} /> : <TrendingDown size={10} />} {trendValue || '+12%'}
            </div>
          )}
        </div>
      </div>
      <div className="relative z-10">
        <span className={`matte-label ${dark ? 'text-white/40' : 'text-slate-500'} block mb-1`}>{title}</span>
        <div className={`text-2xl font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>
          {typeof value === 'number' && (title.toLowerCase().includes('capital') || title.toLowerCase().includes('ingreso') || title.toLowerCase().includes('inversión') || title.toLowerCase().includes('venta') && !title.toLowerCase().includes('realizadas')) ? formatPrice(value) : value}
        </div>
        {subtitle && <p className={`matte-label ${dark ? 'text-white/30' : 'text-slate-400'} mt-1`}>{subtitle}</p>}
      </div>
    </div>
  );
};

const SectionHeader = ({ title, subtitle, icon: Icon, dark = false }) => (
  <div className="flex flex-col gap-1 mb-6 font-['Segoe_UI']">
    <div className="flex items-center gap-2">
      {Icon && <div className={`p-1.5 ${dark ? 'bg-white/10 text-blue-400' : 'bg-blue-600/10 text-blue-600'} rounded-system-card`}><Icon size={14} /></div>}
      <h2 className={`matte-card-title !px-0 !mb-0 ${dark ? '!text-white' : '!text-slate-900'} !text-sm block`}>{title}</h2>
    </div>
    {subtitle && <p className={`text-xs ${dark ? 'text-white/40' : 'text-slate-500'} font-medium`}>{subtitle}</p>}
  </div>
);

const TabButton = ({ id, label, icon: Icon, activeTab, setActiveTab }) => (
  <button
    onClick={() => setActiveTab(id)}
    className={`flex items-center gap-2 px-6 py-3 rounded-system-button matte-label font-['Segoe_UI'] ${activeTab === id
      ? 'bg-slate-900 text-white shadow-lg shadow-slate-200 scale-[1.02]'
      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
      }`}
  >
    <Icon size={16} />
    {label}
  </button>
);

const Accordion = ({ title, icon: Icon, isOpen: propIsOpen, onToggle: propOnToggle, defaultOpen = false, children, extra }) => {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);

  // Use props if provided, otherwise use internal state
  const isOpen = propOnToggle ? propIsOpen : internalIsOpen;
  const toggle = propOnToggle || (() => setInternalIsOpen(!internalIsOpen));

  return (
    <div className="border border-slate-200 rounded-system-card overflow-hidden bg-white hover:border-slate-300 transition-colors shadow-sm font-['Segoe_UI']">
      <div
        className="w-full flex items-center justify-between p-5 text-left transition-colors cursor-pointer"
        onClick={toggle}
      >
        <div className="flex items-center gap-3">
          {Icon && <div className="p-2 bg-slate-100 rounded-system-card text-slate-500"><Icon size={16} /></div>}
          <span className="text-slate-900 matte-card-title !px-0 !mb-0 block">{title}</span>
        </div>
        <div className="flex items-center gap-4">
          {extra}
          <div className={`p-1.5 rounded-system-card border border-slate-200 transition-all ${isOpen ? 'rotate-180 bg-slate-900 border-slate-900 text-white' : 'text-slate-400'}`}>
            <ChevronDown size={14} />
          </div>
        </div>
      </div>
      <div className={`transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
        <div className="p-5 pt-0 border-t border-slate-100">
          {children}
        </div>
      </div>
    </div>
  );
};

const ReportsDashboard = () => {
  const { products, movements, purchases, sales, isLoading: storeLoading } = useStore();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('general');
  const [timeRange, setTimeRange] = useState('6M');
  const [chartMode, setChartMode] = useState('ingresos'); // 'ingresos' vs 'gastos'
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [searchTerms, setSearchTerms] = useState({
    inventory: '',
    sales: '',
    purchases: ''
  });

  const handleExport = (data, filename) => {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).map(val => `"${val}"`).join(','));
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Data & Filtering Logic (Before early return to avoid Hook violation) ---
  const {
    overview,
    categoryDistribution: rawDistribution,
    topClients,
    trends: rawTrends,
    inventoryHealth,
    topInventoryValue,
    salesByPaymentMethod,
    topSellingProducts,
    topSuppliers
  } = reportData || {};

  const trends = useMemo(() => {
    if (!rawTrends) return [];
    if (timeRange === '1M') return rawTrends.slice(-1);
    if (timeRange === '3M') return rawTrends.slice(-3);
    if (timeRange === '6M') return rawTrends.slice(-6);
    return rawTrends;
  }, [rawTrends, timeRange]);

  const categoryDistribution = useMemo(() => {
    return rawDistribution || [];
  }, [rawDistribution]);

  const filteredSales = useMemo(() => {
    return (sales || []).filter(m => {
      const matchesSearch = (m.clienteNombre || 'Consumidor Final').toLowerCase().includes(searchTerms.sales.toLowerCase()) || m.id.toString().includes(searchTerms.sales.toLowerCase());
      const matchesMonth = selectedMonth === 'all' || m.fecha.includes(`-${MonthMap[selectedMonth]}-`);
      return matchesSearch && matchesMonth;
    });
  }, [sales, searchTerms.sales, selectedMonth]);

  const filteredPurchases = useMemo(() => {
    return (purchases || []).filter(p => {
      const matchesSearch = (p.proveedor_nombre || '').toLowerCase().includes(searchTerms.purchases.toLowerCase()) || p.id.toString().includes(searchTerms.purchases.toLowerCase());
      const matchesMonth = selectedMonth === 'all' || p.fecha?.includes(`-${MonthMap[selectedMonth]}-`);
      return matchesSearch && matchesMonth;
    });
  }, [purchases, searchTerms.purchases, selectedMonth]);

  const filteredInventory = useMemo(() => {
    return (products || []).filter(p =>
      p.nombre.toLowerCase().includes(searchTerms.inventory.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerms.inventory.toLowerCase())
    );
  }, [products, searchTerms.inventory]);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/reports');
        if (!response.ok) throw new Error('Failed to fetch reports');
        const data = await response.json();
        setReportData(data);
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  if (loading || storeLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand"></div>
        <p className="text-slate-400 font-medium animate-pulse">Generando análisis de negocio...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-8 h-full min-h-[calc(100vh-140px)] pb-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Analítica e inteligencia
            </span>
            <span className="text-slate-400 matte-label flex items-center gap-1.5 px-1 pb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.indigo.50/0.5)] [--badge-text:theme(colors.indigo.600)] [--badge-border:theme(colors.indigo.100/0.5)]">
              Modo estratégico
            </span>
            {topSellingProducts && topSellingProducts.length > 0 && (
              <span className="matte-badge animate-pulse gap-1.5 focus-within:ring-2">
                Top: {topSellingProducts[0].nombre}
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            Análisis de negocio
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1 matte-label block">
            Dashboard estratégico de StockMaster Pro
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
          <div className="matte-tabs-group">
            {['1M', '3M', '6M', '1A'].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`matte-tab-item ${timeRange === range ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
              >
                {range}
              </button>
            ))}
          </div>

          {/* Month Dropdown */}
          <div className="relative group">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-hover:text-brand transition-colors" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-system-input text-slate-600 appearance-none focus:ring-2 focus:ring-brand/10 outline-none cursor-pointer matte-label"
            >
              <option value="all">Todo el año</option>
              {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <Button
            onClick={() => window.print()}
            icon={Download}
            className="!bg-slate-900 hover:!bg-slate-800 matte-label h-9"
          >
            Imprimir reporte
          </Button>
        </div>
      </header>

      <nav className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar no-scrollbar font-['Segoe_UI']">
        <TabButton id="general" label="Vista general" icon={LayoutDashboard} activeTab={activeTab} setActiveTab={setActiveTab} />
        <TabButton id="inventory" label="Inventario" icon={ClipboardList} activeTab={activeTab} setActiveTab={setActiveTab} />
        <TabButton id="sales" label="Ventas" icon={ShoppingCart} activeTab={activeTab} setActiveTab={setActiveTab} />
        <TabButton id="purchases" label="Compras" icon={Ship} activeTab={activeTab} setActiveTab={setActiveTab} />
      </nav>

      <div className="flex flex-col gap-8">
        {activeTab === 'general' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Standardized Strategic KPI Cards */}
              <StatCard
                title="Ventas totales"
                value={overview?.totalSales || 0}
                icon={TrendingUp}
                color="emerald"
                trend={parseFloat(overview?.revenueGrowth) >= 0 ? 'up' : 'down'}
                trendValue={overview?.revenueGrowth ? `${overview.revenueGrowth}%` : null}
                subtitle="Ingresos brutos acumulados"
                dark={true}
              />
              <StatCard
                title="Margen de ganancia"
                value={overview?.profitMargin ? `${overview.profitMargin}%` : '0%'}
                icon={PieChart}
                color="emerald"
                subtitle="Rentabilidad sobre ventas"
                trend={parseFloat(overview?.profitMargin) > 20 ? 'up' : 'down'}
              />
              <StatCard
                title="Gastos (compras)"
                value={overview?.totalPurchases || 0}
                icon={Briefcase}
                color="amber"
                subtitle="Inversión en abastecimiento"
              />
              <StatCard
                title="Valor de inventario"
                value={overview?.inventoryValue || 0}
                icon={Package}
                color="indigo"
                subtitle="Valoración de existencias"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white rounded-system-card p-8 border border-slate-200 shadow-sm flex flex-col h-[500px] overflow-hidden relative font-['Segoe_UI']">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Tendencia comercial</h2>
                    <p className="text-slate-500 matte-label">Histórico de los últimos {trends.length} meses</p>
                  </div>
                  <div className="matte-chart-tabs">
                    <button
                      onClick={() => setChartMode('ingresos')}
                      className={`matte-chart-tab ${chartMode === 'ingresos' ? 'matte-chart-tab-active' : 'matte-chart-tab-inactive'}`}
                    >
                      Ingresos
                    </button>
                    <button
                      onClick={() => setChartMode('gastos')}
                      className={`matte-chart-tab ${chartMode === 'gastos' ? 'matte-chart-tab-active' : 'matte-chart-tab-inactive'}`}
                    >
                      Gastos
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex items-end justify-between gap-3 h-full mb-8 px-2 max-h-[220px]">
                  {trends?.length > 0 ? trends.map((item, idx) => {
                    const maxValue = Math.max(...trends.map(t => chartMode === 'ingresos' ? t.sales : t.purchases), 10);
                    const val = chartMode === 'ingresos' ? item.sales : item.purchases;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-3 group h-full">
                        <div className="relative w-full flex items-end justify-center h-full max-w-[42px] min-h-[150px]">
                          {/* Progress Bar background - Standardized with universal token */}
                          <div className="absolute inset-0 rounded-chart-bar" style={{ backgroundColor: 'var(--color-chart-bar)' }} />
                          {/* Dynamic value bar - Powered by universal tokens */}
                          <div
                            className="relative w-full rounded-chart-bar transition-all duration-700 transform origin-bottom hover:scale-x-105 group-hover:shadow-lg"
                            style={{
                              height: `${(val / maxValue) * 100}%`,
                              backgroundColor: chartMode === 'ingresos' ? 'var(--color-chart-fill)' : '#fecdd3' // rose-200 for gastos
                            }}
                          />
                          {/* Hover state overlay */}
                          <div
                            className="absolute inset-0 rounded-chart-bar opacity-0 group-hover:opacity-100 transition-all duration-300"
                            style={{
                              backgroundColor: chartMode === 'ingresos' ? 'var(--color-chart-active)' : '#f43f5e', // rose-500
                              boxShadow: chartMode === 'ingresos' ? '0 10px 15px -3px var(--color-chart-active-glow)' : '0 10px 15px -3px rgba(244, 63, 94, 0.2)',
                              height: `${(val / maxValue) * 100}%`
                            }}
                          />
                          {/* Tooltip value */}
                          <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white matte-label px-3 py-1.5 rounded-system-card opacity-0 group-hover:opacity-100 transition-all transform group-hover:-translate-y-1 whitespace-nowrap z-20 shadow-xl">
                            {formatPrice(val)}
                          </div>
                        </div>
                        <span className="text-slate-400 group-hover:text-slate-900 transition-colors text-center h-4 flex items-center matte-label">
                          {item.mes}
                        </span>
                      </div>
                    );
                  }) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2 italic text-sm">
                      <Activity size={32} className="opacity-20" />
                      No hay datos para el periodo seleccionado
                    </div>
                  )}
                </div>

                {/* BI Footer Stats - Perfectly Aligned with Main Dashboard */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-auto pt-6 border-t border-slate-100">
                  <div>
                    <div className="matte-label text-slate-400 mb-1 block">Crecimiento</div>
                    <div className={`text-lg font-bold ${parseFloat(overview?.revenueGrowth) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {parseFloat(overview?.revenueGrowth) >= 0 ? '+' : ''}{overview?.revenueGrowth}%
                    </div>
                  </div>
                  <div>
                    <div className="matte-label text-slate-400 mb-1 block">T. promedio</div>
                    <div className="text-lg font-bold text-slate-800">{formatPrice(overview?.avgOrderValue || 0)}</div>
                  </div>
                  <div>
                    <div className="matte-label text-slate-400 mb-1 block">Margen BI</div>
                    <div className="text-lg font-bold text-blue-600">{overview?.profitMargin || 0}%</div>
                  </div>
                  <div>
                    <div className="matte-label text-slate-400 mb-1 block">Meta mensual</div>
                    <div className="text-lg font-bold text-brand">{Math.round(((overview?.totalSales || 0) / 5000) * 100)}%</div>
                  </div>
                </div>
              </div>

              {/* Categories Breakdown - Premium Matte BI Style */}
              <div className="bg-[#121212] rounded-system-card p-8 border border-white/5 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand/10 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-brand/20 transition-colors"></div>
                <div className="flex justify-between items-start mb-10">
                  <SectionHeader title="Distribución" subtitle="Análisis de Carteras" icon={PieChart} dark={true} />
                  <span className="bg-blue-600/20 text-blue-400 px-3 py-1 rounded-system-button shadow-sm border border-blue-600/20 animate-pulse matte-label">
                    Métrico clave
                  </span>
                </div>
                <div className="space-y-4 mt-10">
                  {categoryDistribution?.length > 0 ? categoryDistribution.slice(0, 6).map((cat, idx) => {
                    const totalValueAll = categoryDistribution.reduce((acc, c) => acc + c.value, 0);
                    const marketShare = totalValueAll > 0 ? ((cat.value / totalValueAll) * 100).toFixed(1) : 0;
                    const maxVal = Math.max(...categoryDistribution.map(c => c.value), 1);
                    const percent = (cat.value / maxVal) * 100;
                    const colors = ['bg-brand', 'bg-emerald-500', 'bg-amber-500', 'bg-indigo-500', 'bg-rose-500', 'bg-slate-500'];

                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-system-card bg-[#242424] border border-white/5 hover:bg-[#2a2a2a] transition-all group/item"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="text-white/40 block mb-0.5 matte-label">{cat.name || 'Otros'}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-white">{formatPrice(cat.value)}</span>
                              <span className="text-brand bg-brand/10 px-1.5 py-0.5 rounded-system-card matte-label">
                                {marketShare}% share
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="matte-label text-white/30 block mb-1">Items</span>
                            <span className="text-xs font-bold text-white/70 italic">Vol. {Math.floor(cat.value / 100)}</span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-chart-bar overflow-hidden relative shadow-inner" style={{ backgroundColor: 'var(--color-chart-bar)' }}>
                          <div
                            className="h-full relative group-hover/item:brightness-110 transition-all"
                            style={{
                              width: `${percent}%`,
                              backgroundColor: 'var(--color-chart-fill)'
                            }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0" />
                          </div>
                          {/* Active hover fill */}
                          <div
                            className="absolute inset-0 opacity-0 group-hover/item:opacity-100 transition-all duration-300"
                            style={{
                              width: `${percent}%`,
                              backgroundColor: 'var(--color-chart-active)',
                              boxShadow: '0 0 10px var(--color-chart-active-glow)'
                            }}
                          />
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="py-12 flex flex-col items-center justify-center text-white/10 gap-3 italic text-xs">
                      <PieChart size={32} className="opacity-10" />
                      Sin categorías registradas
                    </div>
                  )}
                </div>
              </div>
            </div>

            <Accordion title="Estado de cuenta de movimientos (Avanzado)" icon={Activity} defaultOpen={true}>
              <div className="p-2 space-y-8">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="relative w-full md:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Filtrar por producto o referencia..."
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-system-card text-sm focus:ring-2 focus:ring-brand/10 transition-all outline-none font-medium"
                      value={searchTerms.sales}
                      onChange={(e) => setSearchTerms({ ...searchTerms, sales: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end">
                      <span className="matte-label text-slate-400 block mb-0.5">Últimos movimientos</span>
                      <span className="text-xs font-bold text-slate-900">{reportData?.movementLedger?.length || 0} registros</span>
                    </div>
                    <div className="w-px h-8 bg-slate-100 mx-2"></div>
                    <Button
                      onClick={() => handleExport(reportData?.movementLedger, 'estado_cuenta_inventario')}
                      icon={Download}
                      variant="outline"
                      className="h-9 matte-label"
                    >
                      Exportar
                    </Button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-system-card border border-slate-100 shadow-sm overflow-hidden bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0f1115] text-white">
                        <th className="p-4 matte-label text-white !bg-transparent border-b border-white/10">Fecha / Ref.</th>
                        <th className="p-4 matte-label text-white !bg-transparent border-b border-white/10">Producto / SKU</th>
                        <th className="p-4 matte-label text-white !bg-transparent border-b border-white/10 text-center">Operación</th>
                        <th className="p-4 matte-label text-white !bg-transparent border-b border-white/10 text-right">Cantidad</th>
                        <th className="p-4 matte-label text-white !bg-transparent border-b border-white/10 text-right">Impacto aprox.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {(reportData?.movementLedger || [])
                        .filter(m => 
                          m.productoNombre.toLowerCase().includes(searchTerms.sales.toLowerCase()) || 
                          m.sku.toLowerCase().includes(searchTerms.sales.toLowerCase()) ||
                          (m.motivo || '').toLowerCase().includes(searchTerms.sales.toLowerCase())
                        )
                        .slice(0, 50)
                        .map((m, idx) => {
                          const isEntry = m.tipo === 'ENTRADA';
                          const isExit = m.tipo === 'SALIDA';
                          const isAdj = m.tipo === 'AJUSTE';
                          const val = m.cantidad * (isEntry ? m.costoUnitario : m.precioVenta);

                          return (
                            <tr key={m.id} className="hover:bg-slate-50/80 transition-all group">
                              <td className="p-4">
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold text-slate-900">{m.fecha}</span>
                                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                                    {m.motivo || `REF #${m.referencia_id || m.id}`}
                                  </span>
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-system-card overflow-hidden bg-slate-100 shrink-0">
                                    <img src={m.img} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-sm font-bold text-slate-800 truncate">{m.productoNombre}</span>
                                    <span className="text-[10px] text-slate-400 font-mono">{m.sku}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-center">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                  isEntry ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                  isExit ? 'bg-rose-50 text-rose-600 border-rose-100' : 
                                  'bg-amber-50 text-amber-600 border-amber-100'
                                }`}>
                                  {isEntry ? <ArrowUpRight size={10} /> : isExit ? <ArrowDownRight size={10} /> : <Activity size={10} />}
                                  {m.tipo}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <span className={`text-sm font-bold ${isEntry ? 'text-emerald-600' : isExit ? 'text-rose-600' : 'text-slate-900'}`}>
                                  {isEntry ? '+' : isExit ? '-' : ''}{m.cantidad}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex flex-col items-end">
                                  <span className="text-sm font-bold text-slate-900">{formatPrice(val)}</span>
                                  <span className="text-[10px] text-slate-400">Valor contable</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                <div className="bg-slate-50 p-4 rounded-system-card border border-slate-200 flex items-start gap-4">
                  <div className="p-2 bg-slate-900 rounded-system-card text-white shrink-0">
                    <Info size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 mb-1">Guía del estado de cuenta</h4>
                    <p className="matte-label text-slate-500 leading-relaxed text-xs">
                      Este reporte muestra la trazabilidad completa de su inventario. Las <strong>entradas</strong> reflejan el costo de adquisición, mientras que las <strong>salidas</strong> se valorizan al precio de venta actual. Los ajustes manuales ayudan a conciliar diferencias por merma o rotación.
                    </p>
                  </div>
                </div>
              </div>
            </Accordion>

          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Activos en Stock"
                value={products.reduce((acc, p) => acc + p.stock, 0)}
                icon={Package}
                color="blue"
              />
              <StatCard
                title="Capital Invertido"
                value={overview?.inventoryValue || 0}
                icon={DollarSign}
                color="indigo"
              />
              <StatCard
                title="Stock Bajo Mín."
                value={inventoryHealth?.length || 0}
                icon={AlertTriangle}
                color="amber"
              />
              <StatCard
                title="Índice de Rotación"
                value="12.4x"
                icon={RefreshCcw}
                color="blue"
              />
            </div>

            <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm">
              <SectionHeader title="Alertas de reposición" subtitle="Suministro requiere atención" icon={AlertTriangle} />
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="py-4 matte-label text-slate-400">Nombre / sku</th>
                      <th className="py-4 matte-label text-slate-400 text-center">Actual</th>
                      <th className="py-4 matte-label text-slate-400 text-right">Nivel crítico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {inventoryHealth?.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-5">
                          <p className="text-sm font-bold text-slate-800">{item.nombre}</p>
                          <p className="text-slate-400 matte-label">{item.sku}</p>
                        </td>
                        <td className="py-5 text-center">
                          <span className="px-3 py-1 rounded-system-card bg-rose-50 text-rose-500 border border-rose-100 matte-label">
                            {item.stock} unid.
                          </span>
                        </td>
                        <td className="py-5 text-right font-bold text-xs text-slate-400 italic">Mín. {item.stockMin}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <Accordion
              title="Reporte completo de existencias"
              icon={ClipboardList}
              extra={<button onClick={(e) => { e.stopPropagation(); handleExport(filteredInventory, 'inventario'); }} className="text-brand hover:underline matte-label">Exportar excel</button>}
            >
              <div className="p-2 space-y-6">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filtrar inventario..."
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-system-card text-sm"
                    value={searchTerms.inventory}
                    onChange={(e) => setSearchTerms({ ...searchTerms, inventory: e.target.value })}
                  />
                </div>
                <div className="overflow-x-auto rounded-system-card border border-slate-100">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="p-4 matte-label text-slate-400">Producto</th>
                        <th className="p-4 matte-label text-slate-400 text-right">Stock</th>
                        <th className="p-4 matte-label text-slate-400 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredInventory.map(p => (
                        <tr key={p.id}>
                          <td className="p-4 text-sm font-bold text-slate-800">{p.nombre}</td>
                          <td className="p-4 text-right text-xs font-bold text-slate-500">{p.stock}</td>
                          <td className="p-4 text-right text-sm font-bold text-brand">{formatPrice(p.stock * p.costo)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Accordion>
          </div>
        )}

        {activeTab === 'sales' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Ventas Totales"
                value={overview?.totalSales || 0}
                icon={TrendingUp}
                color="emerald"
                trend={parseFloat(overview?.salesGrowth) >= 0 ? 'up' : 'down'}
                trendValue={overview?.salesGrowth ? `${overview.salesGrowth}%` : null}
                dark={true}
              />
              <StatCard
                title="Ticket Medio"
                value={overview?.totalSales ? formatPrice(overview.totalSales / (topClients?.length || 1)) : '$0.00'}
                icon={DollarSign}
                color="emerald"
              />
              <StatCard
                title="Fidelidad"
                value="84%"
                icon={Users}
                color="indigo"
              />
              <StatCard
                title="Transacciones"
                value={movements.length}
                icon={ShoppingCart}
                color="blue"
              />
            </div>

            <Accordion
              title="Bitácora de ventas transaccional"
              icon={ShoppingCart}
              extra={<button onClick={() => handleExport(filteredSales, 'ventas')} className="text-brand hover:underline matte-label">Exportar excel</button>}
            >
              <div className="p-2 space-y-6">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar por cliente o factura..."
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-system-card text-sm"
                    value={searchTerms.sales}
                    onChange={(e) => setSearchTerms({ ...searchTerms, sales: e.target.value })}
                  />
                </div>
                <div className="overflow-x-auto rounded-system-card border border-slate-100">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="p-4 matte-label text-slate-400">Factura / cliente</th>
                        <th className="p-4 matte-label text-slate-400 text-center">Método</th>
                        <th className="p-4 matte-label text-slate-400 text-right">Monto neto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSales.map(m => (
                        <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4">
                            <p className="text-sm font-bold text-slate-800">#{m.id} - {m.clienteNombre || 'Consumidor Final'}</p>
                            <p className="text-slate-400 matte-label">{m.fecha}</p>
                          </td>
                          <td className="p-4 text-center">
                            <span className="px-2 py-1 bg-slate-100 rounded-system-card text-slate-500 matte-label">{m.metodoPago || 'Efectivo'}</span>
                          </td>
                          <td className="p-4 text-right text-sm font-bold text-emerald-600">{formatPrice(m.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Accordion>
          </div>
        )}

        {activeTab === 'purchases' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Inversión Total"
                value={overview?.totalPurchases || 0}
                icon={Briefcase}
                color="amber"
              />
              <StatCard
                title="Órdenes"
                value={purchases.length}
                icon={Ship}
                color="blue"
              />
              <StatCard
                title="Proveedores"
                value={topSuppliers?.length || 0}
                icon={Users}
                color="indigo"
              />
              <StatCard
                title="Items Recibidos"
                value={purchases.reduce((acc, p) => acc + (p.items?.length || 0), 0)}
                icon={Package}
                color="blue"
              />
            </div>

            <Accordion
              title="Seguimiento de abastecimiento"
              icon={Truck}
              extra={<button onClick={(e) => { e.stopPropagation(); handleExport(filteredPurchases, 'compras'); }} className="text-brand hover:underline matte-label">Exportar excel</button>}
            >
              <div className="p-6 space-y-6">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar por proveedor o ID..."
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-system-card text-sm"
                    value={searchTerms.purchases}
                    onChange={(e) => setSearchTerms({ ...searchTerms, purchases: e.target.value })}
                  />
                </div>
                <div className="overflow-x-auto rounded-system-card border border-slate-100">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="p-4 matte-label text-slate-400">Orden</th>
                        <th className="p-4 matte-label text-slate-400">Proveedor</th>
                        <th className="p-4 matte-label text-slate-400 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPurchases.map(p => (
                        <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 text-xs font-bold text-slate-500">#{p.id}</td>
                          <td className="p-4 text-sm font-bold text-slate-800">{p.proveedor_nombre}</td>
                          <td className="p-4 text-right text-sm font-bold text-brand">{formatPrice(p.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Accordion>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsDashboard;
