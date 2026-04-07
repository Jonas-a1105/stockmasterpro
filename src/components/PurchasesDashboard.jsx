import React, { useEffect, useState, useMemo } from 'react';
import {
  Search, Briefcase, Calendar, Filter,
  TrendingUp, DollarSign, ShoppingBag, Receipt,
  ChevronDown, ChevronRight, Eye, Package,
  CreditCard, Wallet, Banknote, Clock,
  ArrowUpRight, ArrowDownRight, Hash, User,
  FileText, Download, X, Plus, Truck
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { formatPrice, formatDateLong } from '../utils/formatters.js';
import { Button } from './ui/Button.jsx';

export const PurchasesDashboard = () => {
  const {
    purchases, purchasesTab, setPurchasesTab,
    fetchPurchases, openModal, setActiveModule
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  const handleExport = () => {
    const headers = ['ID', 'Proveedor', 'Fecha', 'Método Pago', 'Total', 'Notas'];
    const rows = filteredPurchases.map(p => [
      `ORD-${String(p.id).padStart(4, '0')}`,
      p.supplierNombre,
      p.fecha,
      p.metodoPago,
      p.total,
      p.notas || ''
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `compras_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Stats
  const stats = useMemo(() => {
    const total = purchases.reduce((acc, p) => acc + (p.total || 0), 0);
    const count = purchases.length;
    const methodMap = {};
    purchases.forEach(p => {
      const method = p.metodoPago || 'N/A';
      methodMap[method] = (methodMap[method] || 0) + 1;
    });

    return { total, count, methodMap };
  }, [purchases]);

  // Filtering
  const filteredPurchases = useMemo(() => {
    let filtered = [...purchases];

    // Tab filter
    if (purchasesTab === 'transferencia') filtered = filtered.filter(p => p.metodoPago === 'TRANSFERENCIA');
    if (purchasesTab === 'efectivo') filtered = filtered.filter(p => p.metodoPago === 'EFECTIVO');
    if (purchasesTab === 'credito') filtered = filtered.filter(p => p.metodoPago === 'CRÉDITO');

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        (p.supplierNombre && p.supplierNombre.toLowerCase().includes(q)) ||
        (p.referencia && p.referencia.toLowerCase().includes(q)) ||
        String(p.id).includes(q) ||
        (p.items && p.items.some(i => i.productNombre && i.productNombre.toLowerCase().includes(q)))
      );
    }

    return filtered;
  }, [purchases, purchasesTab, searchQuery]);

  const getPaymentIcon = (m) => {
    const method = (m || '').toUpperCase();
    switch (method) {
      case 'EFECTIVO': return <DollarSign size={14} />;
      case 'TRANSFERENCIA': return <CreditCard size={14} />;
      case 'CREDITO': return <Clock size={14} />;
      default: return <Briefcase size={14} />;
    }
  };

  const getPaymentStyle = (m) => {
    const method = (m || '').toUpperCase();
    switch (method) {
      case 'EFECTIVO': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'TRANSFERENCIA': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'CREDITO': return 'bg-amber-50 text-amber-700 border-amber-100';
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
              Gestión de suministros
            </span>
            <span className="text-slate-400 flex items-center gap-1.5 px-1 matte-label">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.amber.50/0.5)] [--badge-text:theme(colors.amber.600)] [--badge-border:theme(colors.amber.100/0.5)]">
              {purchases.length} órdenes
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.emerald.50/0.5)] [--badge-text:theme(colors.emerald.600)] [--badge-border:theme(colors.emerald.100/0.5)] flex items-center gap-1.5 font-mono">
              <DollarSign size={10} /> {stats.total.toLocaleString()} inversión total
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Gestión de compras
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Control de abastecimiento y órdenes a proveedores
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => openModal('orderForm')}
            className="shadow-lg shadow-brand/20 py-2.5 px-6"
            icon={Plus}
          >
            Nueva orden
          </Button>
        </div>
      </header>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div
          className="bg-[#0f1115] rounded-system-card p-6 text-white relative overflow-hidden group shadow-2xl hover:shadow-emerald-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer border border-white/5"
        >
          {/* Subtle background glow */}
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          <div className="relative z-10 flex justify-between items-start mb-4">
            <div className="bg-emerald-500/10 p-2.5 rounded-system-card text-emerald-400 backdrop-blur-sm border border-emerald-500/20 group-hover:bg-emerald-500 group-hover:text-[#0f1115] transition-all duration-500">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="relative z-10">
            <span className="text-sm font-medium text-white/50 block mb-1">Inversión total</span>
            <div className="text-2xl font-bold text-white flex items-baseline gap-1">
              <span className="text-emerald-400/60 font-medium">$</span>{stats.total.toLocaleString()}<span className="text-white/20 text-lg">.00</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all text-slate-900 cursor-default group">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-blue-50 p-2.5 rounded-system-card text-blue-600 group-hover:bg-blue-600 group-hover:text-white group-hover:scale-110 transition-all duration-300">
              <ShoppingBag size={20} />
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 matte-label">total</span>
          </div>
          <span className="text-sm font-medium text-slate-500 block mb-1">Órdenes generadas</span>
          <div className="text-2xl font-bold">{stats.count}</div>
        </div>

        <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all text-slate-900 cursor-default group">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-emerald-50 p-2.5 rounded-system-card text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white group-hover:scale-110 transition-all duration-300">
              <Truck size={20} />
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 matte-label">Válido</span>
          </div>
          <span className="text-sm font-medium text-slate-500 block mb-1">Proveedores activos</span>
          <div className="text-2xl font-bold">{useStore.getState().suppliers.length}</div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 flex flex-col gap-6">
          {/* SEARCH & TABS */}
          <div className="flex flex-col xl:flex-row justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Buscar por orden, proveedor o producto..."
                className="input-standard pl-12 h-12"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
            <div className="matte-tabs-group self-start">
              {['todos', 'efectivo', 'transferencia', 'credito'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setPurchasesTab(tab)}
                  className={`matte-tab-item ${purchasesTab === tab ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
                >
                  {tab === 'todos' ? 'Todos' : tab === 'credito' ? 'Crédito' : tab === 'efectivo' ? 'Efectivo' : 'Transferencia'}
                </button>
              ))}
            </div>
          </div>

          {/* LIST */}
          <div className="space-y-3">
            {filteredPurchases.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-slate-200 rounded-system-card p-20 text-center">
                <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                  <Briefcase size={32} />
                </div>
                <p className="text-slate-400 matte-label">No hay órdenes de compra</p>
                <p className="text-slate-300 text-xs mt-1">Las órdenes que generes aparecerán aquí</p>
              </div>
            ) : (
              filteredPurchases.map(order => {
                const isExpanded = expandedId === order.id;
                return (
                  <div key={order.id} className={`bg-white rounded-system-card border transition-all ${isExpanded ? 'border-brand shadow-lg ring-1 ring-brand/10' : 'border-slate-200 shadow-sm hover:border-brand/30'}`}>
                    <div
                      className="p-4 flex items-center gap-4 cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    >
                      <div className={`w-12 h-12 rounded-system-card flex items-center justify-center ${isExpanded ? 'bg-brand text-white shadow-lg shadow-brand/20' : 'bg-brand/5 text-brand'}`}>
                        <Hash size={20} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-brand matte-label">ORD-{String(order.id).padStart(4, '0')}</span>
                          <span className="text-slate-400 matte-label">• {order.fecha}</span>
                        </div>
                        <h3 className="matte-card-title">{order.supplierNombre}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={`px-2 py-0.5 rounded-system-card border ${getPaymentStyle(order.metodoPago)} flex items-center gap-1.5 matte-label`}>
                            {getPaymentIcon(order.metodoPago)} 
                            <span className="capitalize">{order.metodoPago.toLowerCase()}</span>
                          </span>
                          <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-system-card border border-emerald-100 matte-label">Completado</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-400 mb-0.5 matte-label">Monto total</p>
                        <p className="text-lg font-bold text-slate-900">{formatPrice(order.total)}</p>
                      </div>
                      <div className={`p-1 text-slate-300 transition-all ${isExpanded ? 'rotate-90 text-brand' : ''}`}>
                        <ChevronRight size={20} />
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-2">
                        <div className="bg-slate-50 rounded-system-card border border-slate-100 overflow-hidden">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100/50 border-b border-slate-100 text-slate-400">
                              <tr>
                                <th className="px-4 py-3 matte-label">Producto</th>
                                <th className="px-4 py-3 matte-label text-center">Cant.</th>
                                <th className="px-4 py-3 matte-label text-right">Costo</th>
                                <th className="px-4 py-3 matte-label text-right">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {order.items?.map((item, idx) => (
                                <tr key={idx} className="bg-white/40">
                                  <td className="px-4 py-3 matte-card-title !text-slate-700">
                                    {item.productNombre}
                                    <span className="block text-slate-400 font-mono mt-0.5 matte-label">{item.sku}</span>
                                  </td>
                                  <td className="px-4 py-3 text-center font-semibold">{item.cantidad}</td>
                                  <td className="px-4 py-3 text-right text-slate-500">{formatPrice(item.costo_unitario)}</td>
                                  <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatPrice(item.subtotal)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {order.notas && (
                            <div className="p-4 bg-slate-900 text-white/70 text-[10px] border-t border-white/5 italic">
                              " {order.notas} "
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* SIDE ACTIONS */}
        <div className="lg:w-80 flex flex-col gap-6">
          <div className="bg-white rounded-system-card p-6 shadow-sm border border-slate-200">
            <h3 className="matte-card-title !px-0 !mb-4">Accesos rápidos</h3>
            <div className="space-y-2">
              <button
                onClick={() => setActiveModule('reports')}
                className="w-full flex items-center gap-3 p-3 rounded-system-card hover:bg-slate-50 text-slate-600 text-sm font-bold transition-all border border-transparent hover:border-[#00c07f] group"
              >
                <div className="bg-brand/5 p-2 rounded-system-card text-brand group-hover:bg-brand group-hover:text-white transition-all shadow-sm">
                  <FileText size={18} />
                </div>
                <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors">Reporte de inversión</span>
              </button>
              <button
                onClick={handleExport}
                className="w-full flex items-center gap-3 p-3 rounded-system-card hover:bg-slate-50 text-slate-600 text-sm font-bold transition-all border border-transparent hover:border-[#00c07f] group"
              >
                <div className="bg-slate-50 p-2 rounded-system-card text-slate-400 group-hover:bg-white group-hover:text-emerald-500 group-hover:shadow-sm transition-all border border-transparent hover:border-emerald-100">
                  <Download size={18} />
                </div>
                <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors">Exportar XLSX</span>
              </button>
            </div>
          </div>

          <div className="bg-emerald-950 rounded-system-card p-6 border border-emerald-900/50 relative overflow-hidden shadow-lg">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-white">
              <Truck size={80} />
            </div>
            <h4 className="text-emerald-400 mb-2 bg-emerald-500/10 px-2 py-0.5 rounded-system-card w-fit matte-label">Consejo pro</h4>
            <p className="text-[11px] text-emerald-50/70 font-medium leading-relaxed relative z-10">
              Las órdenes de compra actualizan automáticamente el stock de tus productos y el historial de transacciones con el proveedor.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
