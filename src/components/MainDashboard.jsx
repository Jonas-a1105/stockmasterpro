import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight,
  Calendar, User, Clock, ChevronRight, History,
  DollarSign, Settings
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { formatDateLong, getGreeting } from '../utils/formatters.js';

export const MainDashboard = () => {
  const navigate = useNavigate();
  const { products, sales, purchases, setActiveModule, dashboardStats, user } = useStore();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';

  const [chartMode, setChartMode] = React.useState('ventas');

  const handleNavigation = (module) => {
    setActiveModule(module);
    navigate(`/${module === 'dashboard' ? '' : module}`);
  };

  // --- Calculations ---
  const stats = useMemo(() => {
    const totalValue = products.reduce((acc, p) => acc + (p.precio * p.stock), 0);
    const lowStockCount = (products || []).filter(p => p.stock <= (p.stockMin || 5)).length;

    // Using Backend BI Stats
    const totalRevenue = dashboardStats?.totalRevenue || 0;
    const todayRevenue = dashboardStats?.todayRevenue || 0;
    const todaySalesCount = dashboardStats?.todaySales || 0;

    // Growth Logic (Today vs Yesterday)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const yesterdayRevenue = (sales || [])
      .filter(s => s.fecha === yesterdayStr)
      .reduce((acc, s) => acc + (s.total || 0), 0);

    const salesGrowth = yesterdayRevenue > 0
      ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue * 100).toFixed(1)
      : '0.0';

    // Chart Data Logic (Last 7 Days)
    const days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const realChartData = days.map(day => {
      if (chartMode === 'ventas') {
        return (sales || []).filter(s => s.fecha === day).length;
      } else {
        return (purchases || []).filter(p => p.fecha === day).length;
      }
    });

    return {
      totalValue,
      lowStockCount,
      totalRevenue,
      todayRevenue,
      todaySalesCount,
      salesGrowth,
      chartData: realChartData,
      maxChartVal: Math.max(...realChartData, 10), // Ensure non-zero max
      avgSale: todaySalesCount > 0 ? (todayRevenue / todaySalesCount).toFixed(0) : 0
    };
  }, [products, sales, purchases, dashboardStats, chartMode]);

  const { chartData, maxChartVal } = stats;


  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="matte-badge">
              Resumen corporativo
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
            <span className="text-slate-400 matte-label flex items-center gap-1.5">
              <Calendar size={12} /> {formatDateLong()}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 leading-none">
            {getGreeting()}, <span className="text-brand">{user?.nombre || 'Administrador'}</span>
          </h1>
          <p className="text-sm text-slate-500 mt-2 matte-label block">
            Hoy el sistema tiene <span className="text-red-500 font-bold">{stats.lowStockCount} ítems</span> con stock crítico.
          </p>
        </div>

      </header>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI: VALOR TOTAL */}
        <div
          onClick={() => handleNavigation('reports')}
          className="bg-[#0f1115] p-6 rounded-system-card border border-white/5 shadow-2xl hover:shadow-emerald-500/10 hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative overflow-hidden"
        >
          {/* Subtle background glow */}
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="w-12 h-12 rounded-system-card bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-[#0f1115] transition-all duration-500">
              <DollarSign size={24} />
            </div>
            <div className={`flex items-center gap-1 matte-label ${parseFloat(stats.salesGrowth) >= 0 ? 'text-emerald-400' : 'text-rose-400'} relative z-10`}>
              {parseFloat(stats.salesGrowth) >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />} {Math.abs(stats.salesGrowth)}%
            </div>
          </div>
          <p className="text-sm text-slate-400 mb-1 relative z-10 matte-label">Valor Inventario</p>
          <h3 className="text-2xl font-bold text-white relative z-10">
            <span className="text-emerald-400">$</span>{stats.totalValue.toLocaleString()}<span className="text-white/20">.00</span>
          </h3>
        </div>

        {/* KPI: STOCK BAJO */}
        <div
          onClick={() => handleNavigation('inventory')}
          className="bg-white p-6 rounded-system-card border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-system-card bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors duration-300">
              <AlertTriangle size={24} />
            </div>
            {stats.lowStockCount > 0 && (
              <span className="bg-red-100 text-red-700 px-2 py-1 rounded-system-card animate-pulse matte-label">
                Crítico
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400 mb-1 matte-label">Stock Bajo</p>
          <h3 className="text-2xl font-bold text-slate-900">
            {stats.lowStockCount} <span className="text-slate-400 text-lg font-bold">Productos</span>
          </h3>
        </div>

        {/* KPI: VENTAS MES */}
        <div
          onClick={() => handleNavigation('sales')}
          className="bg-white p-6 rounded-system-card border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer"
          style={{ fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, system-ui, sans-serif" }}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-system-card bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
              <TrendingUp size={24} />
            </div>
            <span className="bg-slate-100 text-slate-900 px-2.5 py-1.5 rounded-system-card shadow-sm border border-slate-200 matte-label">
              Este mes
            </span>
          </div>
          <p className="text-sm text-slate-400 mb-1 matte-label">Ingresos de Ventas (Acumulado)</p>
          <h3 className="text-3xl font-bold text-slate-900 flex items-baseline gap-1">
            ${stats.totalRevenue.toLocaleString()}<span className="text-slate-400 text-lg">.00</span>
          </h3>
        </div>

        {/* KPI: ORDENES ACTIVAS */}
        <div
          onClick={() => handleNavigation('sales')}
          className="bg-white p-6 rounded-system-card border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-system-card bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors duration-300">
              <Clock size={24} />
            </div>
            <span className={`px-2 py-1 rounded-system-card matte-label ${stats.todaySalesCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
              {stats.todaySalesCount > 0 ? 'Activo' : 'Sin ventas'}
            </span>
          </div>
          <p className="text-sm text-slate-400 mb-1 matte-label">Ventas de Hoy</p>
          <h3 className="text-2xl font-bold text-slate-900">
            {stats.todaySalesCount} <span className="text-slate-400 text-lg font-bold">Operaciones</span>
          </h3>
        </div>
      </div>

      {/* CHARTS & DETAILS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* GROWTH CHART */}
        <div className="lg:col-span-2 bg-white rounded-system-card p-8 border border-slate-200 shadow-sm flex flex-col h-[480px] overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div>
              <h2 className="matte-card-title !px-0 !mb-0 !text-xl">Tendencia de Movimientos</h2>
              <p className="text-sm text-slate-500 matte-label">Volumen diario de operaciones (7 días)</p>
            </div>
            <div className="matte-chart-tabs">
              <button
                onClick={() => setChartMode('ventas')}
                className={`matte-chart-tab ${chartMode === 'ventas' ? 'matte-chart-tab-active' : 'matte-chart-tab-inactive'}`}
              >
                Ventas
              </button>
              <button
                onClick={() => setChartMode('stock')}
                className={`matte-chart-tab ${chartMode === 'stock' ? 'matte-chart-tab-active' : 'matte-chart-tab-inactive'}`}
              >
                Stock
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-end justify-between gap-3 h-full mb-8 px-2 max-h-[220px]">
            {chartData.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-3 group h-full">
                <div className="relative w-full flex items-end justify-center h-full max-w-[42px] min-h-[150px]">
                  {/* Progress Bar background - Standardized with universal token */}
                  <div className="absolute inset-0 rounded-chart-bar" style={{ backgroundColor: 'var(--color-chart-bar)' }} />
                  {/* Dynamic value bar - Powered by universal tokens */}
                  <div
                    className="relative w-full rounded-chart-bar transition-all duration-700 transform origin-bottom hover:scale-x-105 group-hover:shadow-lg"
                    style={{
                      height: `${(val / maxChartVal) * 100}%`,
                      backgroundColor: chartMode === 'ventas' ? 'var(--color-chart-fill)' : '#bfdbfe', // blue-200 for stock
                    }}
                  />
                  {/* Hover state overlay */}
                  <div
                    className="absolute inset-0 rounded-chart-bar opacity-0 group-hover:opacity-100 transition-all duration-300"
                    style={{
                      backgroundColor: 'var(--color-chart-active)',
                      boxShadow: '0 10px 15px -3px var(--color-chart-active-glow)',
                      height: `${(val / maxChartVal) * 100}%`
                    }}
                  />
                  {/* Tooltip value */}
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white matte-label px-3 py-1.5 rounded-system-card opacity-0 group-hover:opacity-100 transition-all transform group-hover:-translate-y-1 whitespace-nowrap z-20 shadow-xl">
                    {chartMode === 'ventas' ? `${val} ventas` : `${val} entradas`}
                  </div>
                </div>
                <span className="text-slate-400 group-hover:text-slate-900 transition-colors matte-label">Día 0{i + 1}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-auto pt-6 border-t border-slate-100">
            <div>
              <div className="text-slate-400 mb-1 matte-label">Crecimiento</div>
              <div className="text-lg font-bold text-emerald-600">+{stats.salesGrowth}%</div>
            </div>
            <div>
              <div className="text-slate-400 mb-1 matte-label">Promedio</div>
              <div className="text-lg font-bold text-slate-800">${stats.avgSale}</div>
            </div>
            <div>
              <div className="text-slate-400 mb-1 matte-label">Stock ideal</div>
              <div className="text-lg font-bold text-blue-600">{Math.round((products.length - stats.lowStockCount) / (products.length || 1) * 100)}%</div>
            </div>
            <div>
              <div className="text-slate-400 mb-1 matte-label">Meta hoy</div>
              <div className="text-lg font-bold text-brand">{Math.round((stats.todayRevenue / 1000) * 100)}%</div>
            </div>
          </div>
        </div>

        {/* ALERTS & QUICK ACTIONS */}
        <div className="space-y-6">
          {/* CRITICAL STOCK CARD */}
          <div className="bg-[#121212] rounded-system-card p-8 text-white shadow-2xl relative overflow-hidden group border border-white/5">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-orange-600 p-2.5 rounded-system-card shadow-lg shadow-orange-950/40">
                  <AlertTriangle size={20} className="text-white" />
                </div>
                <h3 className="matte-card-title !text-white !px-0">Alertas Críticas</h3>
              </div>

              <div className="space-y-4 mb-8">
                {(() => {
                  const allAlerts = (products || [])
                    .filter(p => p.stock <= (p.stockMin || 5))
                    .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
                  const displayedAlerts = allAlerts.slice(0, 2);
                  const remainingCount = Math.max(0, allAlerts.length - displayedAlerts.length);

                  return (
                    <>
                      {displayedAlerts.map((p, i) => {
                        const stockLimit = p.stockMin || 5;
                        const stockPercent = Math.max(0, Math.min(100, (p.stock / stockLimit) * 100));
                        return (
                          <div key={i} className="p-4 rounded-system-card bg-[#242424] border border-white/5 hover:bg-[#2a2a2a] transition-all group/item">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-system-card bg-orange-600/20 text-orange-400 flex items-center justify-center matte-label ring-1 ring-orange-500/30">
                                  {p.stock}
                                </div>
                                <div>
                                  <p className="text-xs font-bold truncate max-w-[120px] text-white/90">{p.nombre}</p>
                                  <p className="text-white/40 matte-label">Stock crítico</p>
                                </div>
                              </div>
                              <button onClick={() => handleNavigation('inventory')} className="px-2.5 py-1 rounded-system-card bg-[#333333] hover:bg-orange-600 text-white transition-all matte-label">
                                Surtir
                              </button>
                            </div>
                            <div className="h-1 w-full bg-black/40 rounded-full overflow-hidden border border-white/5">
                              <div
                                className={`h-full ${stockPercent < 30 ? 'bg-red-500' : 'bg-orange-500'} transition-all duration-700`}
                                style={{ width: `${stockPercent}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                      {remainingCount > 0 && (
                        <div className="flex items-center justify-center pt-2">
                          <div className="px-4 py-2 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center gap-2 group/more cursor-pointer hover:bg-orange-500/20 transition-all" onClick={() => handleNavigation('inventory')}>
                            <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">+{remainingCount} Alertas más</span>
                            <ChevronRight size={12} className="text-orange-500 group-hover/more:translate-x-0.5 transition-transform" />
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <button
                onClick={() => handleNavigation('inventory')}
                className="w-full flex items-center justify-center gap-2 bg-white text-slate-900 py-3.5 rounded-system-card text-sm font-bold hover:bg-orange-600 hover:text-white transition-all shadow-xl group/btn"
              >
                Gestionar Inventario <ArrowRight size={16} className="text-orange-600 group-hover/btn:text-white transition-colors" />
              </button>
            </div>
          </div>

          {/* QUICK ACTIONS SIDEBAR */}
          <div className="quick-action-card">
            <h3 className="matte-card-title !px-0 !mb-4">Accesos Rápidos</h3>
            <div className="space-y-1.5">
              {[
                { label: 'Historial de Operaciones', icon: History, module: 'movements' },
                { label: 'Reporte de Rentabilidad', icon: TrendingUp, module: 'reports', adminOnly: true },
                { label: 'Administrar Clientes', icon: User, module: 'clients' },
                { label: 'Ajustes del Sistema', icon: Settings, module: 'settings', adminOnly: true },
              ].filter(action => !action.adminOnly || isAdmin).map((action, i) => (
                <button
                  key={i}
                  onClick={() => handleNavigation(action.module)}
                  className="quick-action-item group"
                >
                  <div className="flex items-center gap-3">
                    <div className="quick-action-icon">
                      <action.icon size={16} />
                    </div>
                    <span className="quick-action-text">{action.label}</span>
                  </div>
                  <ChevronRight size={14} className="quick-action-chevron" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CSS REUSED FROM PREVIOUS PREMIUM MODULES */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .leading-none { line-height: 1; }
      `}} />
    </div>
  );
};

const ArrowRight = ({ size, className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M5 12h14m-7-7 7 7-7 7" />
  </svg>
);

export default MainDashboard;
