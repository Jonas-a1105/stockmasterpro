import React, { useEffect, useState, useMemo } from 'react';
import {
  Search, ArrowLeftRight, Calendar, Filter,
  TrendingUp, DollarSign, ShoppingBag, Receipt,
  ChevronDown, ChevronRight, Eye, Package,
  CreditCard, Wallet, Banknote, Clock,
  ArrowUpRight, ArrowDownRight, Hash, User,
  FileText, Download, X, Activity
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { formatPrice, formatDateLong } from '../../utils/formatters.js';
import { Button } from '../ui/Button.jsx';

export const MovementsDashboard = () => {
  const {
    sales, movementsTab, setMovementsTab,
    setActiveModule
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [dateFilter, setDateFilter] = useState('all');

  const handleExport = () => {
    const headers = ['Factura', 'Cliente', 'Fecha', 'Método Pago', 'Total', 'Productos'];
    const rows = filteredMovements.map(m => [
      `FAC-${String(m.id).padStart(4, '0')}`,
      m.clienteNombre || 'Venta al Público',
      m.fecha,
      m.metodoPago || 'N/A',
      m.total,
      m.items?.length || 0
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `movimientos_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Stats
  const stats = useMemo(() => {
    const dataSource = sales || [];
    const total = dataSource.reduce((acc, m) => acc + (m.total || 0), 0);
    const count = dataSource.length;
    const creditSales = dataSource.filter(m => m.metodoPago === 'CRÉDITO');
    const creditTotal = creditSales.reduce((acc, m) => acc + (m.total || 0), 0);
    const avgTicket = count > 0 ? total / count : 0;

    const methodMap = {};
    dataSource.forEach(m => {
      const method = m.metodoPago || 'N/A';
      methodMap[method] = (methodMap[method] || 0) + 1;
    });

    return { total, count, creditTotal, creditCount: creditSales.length, avgTicket, methodMap };
  }, [sales]);

  // Filtering
  const filteredMovements = useMemo(() => {
    let filtered = [...(sales || [])];

    // Tab filter
    if (movementsTab === 'efectivo') filtered = filtered.filter(m => m.metodoPago === 'EFECTIVO');
    if (movementsTab === 'credito') filtered = filtered.filter(m => m.metodoPago === 'CRÉDITO');
    if (movementsTab === 'transferencia') filtered = filtered.filter(m => m.metodoPago === 'TRANSFERENCIA');

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(m =>
        (m.clienteNombre && m.clienteNombre.toLowerCase().includes(q)) ||
        (m.clienteRif && m.clienteRif.toLowerCase().includes(q)) ||
        String(m.id).includes(q) ||
        (m.items && m.items.some(i => i.productoNombre && i.productoNombre.toLowerCase().includes(q)))
      );
    }

    return filtered;
  }, [sales, movementsTab, searchQuery]);

  const getPaymentIcon = (m) => {
    const method = (m || '').toUpperCase();
    switch (method) {
      case 'EFECTIVO': return <Banknote size={14} />;
      case 'CRÉDITO': 
      case 'CREDITO': return <CreditCard size={14} />;
      case 'TRANSFERENCIA': return <Wallet size={14} />;
      default: return <DollarSign size={14} />;
    }
  };

  const getPaymentStyle = (method) => {
    switch (method) {
      case 'EFECTIVO': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'CRÉDITO': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'TRANSFERENCIA': return 'bg-blue-50 text-blue-700 border-blue-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  return (
    <div className="max-w-7xl mx-auto animate-in fade-in">
      {/* HEADER */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Trazabilidad y logística
            </span>
            <span className="text-slate-400 flex items-center gap-1.5 px-1 matte-label">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.slate.100)] [--badge-text:theme(colors.slate.600)] [--badge-border:theme(colors.slate.200/0.5)]">
              Historial: {(sales || []).length}
            </span>
            {(sales || []).filter(m => m.fecha === new Date().toISOString().split('T')[0]).length > 0 && (
              <span className="matte-badge animate-pulse gap-1.5 focus-within:ring-2">
                <Activity size={12} className="opacity-70" /> {(sales || []).filter(m => m.fecha === new Date().toISOString().split('T')[0]).length} Hoy
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Movimientos
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Auditoría completa de entradas, salidas y ajustes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={handleExport}
            variant="secondary"
            icon={Download}
          >
            Exportar XLS
          </Button>
          <Button
            onClick={() => setActiveModule('reports')}
            variant="secondary"
            icon={FileText}
          >
            Reporte
          </Button>
        </div>
      </header>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total Revenue */}
        <div
          className="bg-[#0f1115] rounded-system-card p-6 text-white relative overflow-hidden group shadow-2xl hover:shadow-emerald-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer border border-white/5"
          onClick={() => setActiveModule('reports')}
        >
          {/* Subtle background glow */}
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          <div className="relative z-10 flex justify-between items-start mb-4">
            <div className="bg-emerald-500/10 p-2.5 rounded-system-card text-emerald-400 backdrop-blur-sm border border-emerald-500/20 group-hover:bg-emerald-500 group-hover:text-[#0f1115] transition-all duration-500">
              <DollarSign size={20} />
            </div>
            <span className="bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-system-card border border-emerald-500/20 matte-label">Total</span>
          </div>
          <div className="relative z-10">
            <span className="text-sm font-medium text-white/50 block mb-1">Ingresos totales</span>
            <div className="text-2xl font-bold text-white flex items-baseline gap-1">
              <span className="text-emerald-400/60 font-medium">$</span>{stats.total.toLocaleString()}<span className="text-white/20 text-lg">.00</span>
            </div>
          </div>
        </div>

        {/* Total Sales Count */}
        <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm group hover:shadow-lg hover:-translate-y-1 hover:border-brand/20 transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-brand/5 p-2.5 rounded-system-card text-brand group-hover:bg-brand group-hover:text-white transition-all duration-300">
              <ShoppingBag size={20} />
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-brand matte-label">
              <ArrowUpRight size={12} /> <span>Activas</span>
            </div>
          </div>
          <span className="text-sm font-medium text-slate-500 block mb-1">Ventas registradas</span>
          <div className="text-2xl font-bold text-slate-900">{stats.count}</div>
        </div>

        {/* Average Ticket */}
        <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm group hover:shadow-lg hover:-translate-y-1 hover:border-brand/20 transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-blue-50 p-2.5 rounded-system-card text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
              <Receipt size={20} />
            </div>
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-system-card border border-blue-200/50 matte-label">Promedio</span>
          </div>
          <span className="text-sm font-medium text-slate-500 block mb-1">Ticket promedio</span>
          <div className="text-2xl font-bold text-slate-900">{formatPrice(stats.avgTicket)}</div>
        </div>

        {/* Credits */}
        <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm group hover:shadow-lg hover:-translate-y-1 hover:border-amber-200/60 transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-amber-50 p-2.5 rounded-system-card text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all duration-300">
              <CreditCard size={20} />
            </div>
            <span className="bg-amber-50 text-amber-600 px-2 py-1 rounded-system-card border border-amber-200/50 matte-label">{stats.creditCount} Créditos</span>
          </div>
          <span className="text-sm font-medium text-slate-500 block mb-1">Ventas a crédito</span>
          <div className="text-2xl font-bold text-slate-900">{formatPrice(stats.creditTotal)}</div>
        </div>
      </div>

      {/* MAIN CONTENT: 2-Column Layout */}
      <div className="flex flex-col-reverse lg:flex-row gap-8">

        {/* LEFT: Transactions Table */}
        <div className="lg:w-2/3 xl:w-3/4 flex flex-col gap-6">
          {/* Toolbar */}
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
            <div className="relative w-full xl:max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar por factura, cliente o producto..."
                className="input-standard pl-10 h-12"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
              <div className="matte-tabs-group">
                {['todos', 'efectivo', 'credito', 'transferencia'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setMovementsTab(tab)}
                    className={`matte-tab-item ${movementsTab === tab ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
                  >
                    {tab === 'todos' ? 'Todos' : tab === 'credito' ? 'Crédito' : tab === 'efectivo' ? 'Efectivo' : 'Transferencia'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Transactions List */}
          <div className="overflow-y-auto custom-scrollbar pr-2 space-y-3" style={{ maxHeight: '600px' }}>
            {filteredMovements.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-system-card border border-dashed border-slate-200">
                <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-4">
                  <ArrowLeftRight size={32} />
                </div>
                <p className="text-slate-400 matte-label text-center">No hay movimientos registrados</p>
                <p className="text-slate-300 text-xs mt-1">Realiza tu primera venta para ver el historial</p>
              </div>
            ) : (
              filteredMovements.map((movement) => {
                const isExpanded = expandedId === movement.id;
                return (
                  <div key={movement.id} className={`bg-white rounded-system-card border transition-all ${isExpanded ? 'border-brand shadow-lg ring-1 ring-brand/10' : 'border-slate-200 shadow-sm hover:border-brand/30'}`}>
                    {/* Movement Row */}
                    <div
                      className="flex items-center gap-3 sm:gap-4 p-4 cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : movement.id)}
                    >
                      {/* Left: Icon */}
                      <div className={`w-12 h-12 rounded-system-card flex items-center justify-center flex-shrink-0 ${isExpanded ? 'bg-brand text-white shadow-lg shadow-brand/20' : 'bg-brand/5 text-brand'
                        }`}>
                        <Receipt size={20} />
                      </div>

                      {/* Center: Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="text-brand matte-label">
                            FAC-{String(movement.id).padStart(4, '0')}
                          </span>
                          <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                          <span className="text-[10px] text-slate-400">
                            {movement.fecha}
                          </span>
                        </div>
                        <h3 className="matte-card-title truncate leading-tight">
                          {movement.clienteNombre || 'Venta al Público'}
                        </h3>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">
                          {movement.items?.length || 0} {movement.items?.length === 1 ? 'producto' : 'productos'}
                        </span>
                      </div>

                      {/* Right: Amount & Method */}
                      <div className="hidden md:flex flex-col items-end gap-1 px-4 border-l border-slate-100">
                        <span className="matte-label text-slate-400">Método</span>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-system-card border matte-label ${getPaymentStyle(movement.metodoPago)}`}>
                          {getPaymentIcon(movement.metodoPago)}
                          {movement.metodoPago || 'N/A'}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-0.5 pl-3 min-w-[100px]">
                        <span className="matte-label text-slate-400">Total</span>
                        <span className="text-base font-bold text-slate-900">{formatPrice(movement.total)}</span>
                      </div>

                      {/* Expand Arrow */}
                      <div className={`p-1 text-slate-300 transition-all ${isExpanded ? 'rotate-90 text-brand' : ''}`}>
                        <ChevronRight size={20} />
                      </div>
                    </div>

                    {/* Expanded Detail Panel */}
                    {isExpanded && (
                      <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-2">
                        <div className="bg-slate-50/80 rounded-system-card border border-slate-100 overflow-hidden">
                          {/* Items Header */}
                          <div className="px-5 py-3 bg-white/60 border-b border-slate-100 flex items-center justify-between">
                            <span className="matte-label text-slate-400 flex items-center gap-2">
                              <Package size={12} /> Detalle de productos
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {movement.clienteRif && `RIF: ${movement.clienteRif}`}
                            </span>
                          </div>

                          {/* Items List */}
                          <div className="divide-y divide-slate-100">
                            {movement.items?.map((item, idx) => (
                              <div key={idx} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/60 transition-colors">
                                <div className="w-10 h-10 rounded-system-card bg-white border border-slate-100 overflow-hidden flex-shrink-0 shadow-sm">
                                  <img src={item.img} alt="" className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="matte-card-title truncate">{item.productoNombre}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[9px] text-slate-400 font-mono">{item.sku}</span>
                                    <span className="w-1 h-1 rounded-full bg-slate-200"></span>
                                    <span className="matte-label text-slate-400 !mb-0 !p-0"> {item.categoria}</span>
                                  </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <div className="text-xs font-semibold text-slate-500">
                                    {item.cantidad} × {formatPrice(item.precio_unitario)}
                                  </div>
                                  <div className="text-sm font-semibold text-slate-900">
                                    {formatPrice(item.cantidad * item.precio_unitario)}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Footer Summary */}
                          <div className="px-5 py-3.5 bg-white/60 border-t border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-system-card border md:hidden matte-label ${getPaymentStyle(movement.metodoPago)}`}>
                                {getPaymentIcon(movement.metodoPago)}
                                {movement.metodoPago || 'N/A'}
                              </span>
                              <span className="text-[10px] text-slate-400 flex items-center gap-1.5">
                                <Clock size={10} /> {movement.fecha}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="matte-label text-slate-400">Total factura:</span>
                              <span className="text-base font-semibold text-brand">{formatPrice(movement.total)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: Summary Sidebar */}
        <div className="lg:w-1/3 xl:w-1/4 flex flex-col gap-6">
          {/* Revenue Summary */}
          <div className="bg-slate-50/50 rounded-system-card p-6 border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="w-10 h-10 rounded-system-card bg-white border border-slate-100 flex items-center justify-center text-brand shadow-sm">
                <TrendingUp size={20} strokeWidth={2.5} />
              </div>
              <span className="bg-white text-slate-500 px-2.5 py-1 rounded-system-card border border-slate-200 matte-label">
                Resumen
              </span>
            </div>
            <h2 className="text-sm font-medium text-slate-500 mb-1">Ingresos registrados</h2>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {formatPrice(stats.total)}
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-brand">
              <span>{stats.count} facturas</span>
              <span className="text-slate-400 text-xs">procesadas</span>
            </div>
          </div>

          {/* Payment Methods Breakdown - Premium Dark Theme */}
          <div className="bg-[#121212] rounded-system-card p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-brand animate-pulse" />
                <span className="matte-label text-slate-400">Por método de pago</span>
              </div>
            </div>

            <div className="space-y-6">
              {[
                { key: 'EFECTIVO', label: 'Efectivo', icon: <Banknote size={14} />, color: 'emerald' },
                { key: 'TRANSFERENCIA', label: 'Transferencia', icon: <Wallet size={14} />, color: 'blue' },
                { key: 'CRÉDITO', label: 'Crédito', icon: <CreditCard size={14} />, color: 'amber' }
              ].map(method => {
                const count = stats.methodMap[method.key] || 0;
                const percentage = stats.count > 0 ? (count / stats.count) * 100 : 0;
                const colorClass = method.key === 'EFECTIVO' ? 'emerald' : method.key === 'TRANSFERENCIA' ? 'blue' : 'amber';
                
                return (
                  <div key={method.key} className="group relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-system-card bg-white/5 text-${colorClass}-400 border border-white/5 shadow-inner`}>
                          {method.icon}
                        </div>
                        <div>
                          <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                            {method.label}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold font-mono text-white">
                          {count}
                          <span className="text-[10px] ml-1 text-slate-500 font-normal">FACTS</span>
                        </div>
                        <div className={`text-[10px] font-medium text-${colorClass}-400/80`}>
                          {percentage.toFixed(0)}% del total
                        </div>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5 shadow-inner">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(var(--brand-rgb),0.3)] ${
                          method.key === 'EFECTIVO' ? 'bg-emerald-400' : 
                          method.key === 'TRANSFERENCIA' ? 'bg-blue-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="quick-action-card">
            <h3 className="matte-card-title !px-0 !mb-4">Accesos rápidos</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setActiveModule('reports')}
                className="quick-action-item group"
              >
                <div className="flex items-center gap-3">
                  <div className="quick-action-icon">
                    <FileText size={16} />
                  </div>
                  <span className="quick-action-text">Generar reporte mensual</span>
                </div>
                <ChevronRight size={14} className="quick-action-chevron" />
              </button>
              <button
                onClick={handleExport}
                className="quick-action-item group"
              >
                <div className="flex items-center gap-3">
                  <div className="quick-action-icon">
                    <Download size={16} />
                  </div>
                  <span className="quick-action-text">Exportar a excel</span>
                </div>
                <ChevronRight size={14} className="quick-action-chevron" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
