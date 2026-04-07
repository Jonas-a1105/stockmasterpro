import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, LayoutGrid, List, ArrowUpRight,
  AlertTriangle, ArrowRight, FileText, Download, Package, ChevronRight, Calendar
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { InventoryCard } from './inventory/InventoryCard.jsx';
import { formatDateLong } from '../utils/formatters.js';
import { Button } from './ui/Button.jsx';

export const Dashboard = () => {
  const navigate = useNavigate();
  const { products, activeTab, setActiveTab, viewMode, setViewMode, openModal, user, setActiveModule } = useStore();

  const handleNavigation = (module) => {
    setActiveModule(module);
    navigate(`/${module}`);
  };
  const [searchTerm, setSearchTerm] = useState('');

  const totalValue = products.reduce((acc, p) => acc + (p.precio * p.stock), 0);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch =
        p.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.categoria?.toLowerCase().includes(searchTerm.toLowerCase());

      const isCritical = p.stock <= (p.stock_minimo || 5);
      const hasStock = p.stock > 0;

      if (activeTab === 'bajo') return matchesSearch && isCritical;
      if (activeTab === 'stock') return matchesSearch && hasStock;
      return matchesSearch;
    });
  }, [products, searchTerm, activeTab]);

  const criticalItemsCount = useMemo(() =>
    products.filter(p => p.stock <= (p.stock_minimo || 5)).length,
    [products]);

  const handleExport = () => {
    const headers = ['ID', 'Nombre', 'SKU', 'Categoría', 'Stock', 'Precio', 'Valor total'];
    const rows = filteredProducts.map(p => [
      p.id,
      p.nombre,
      p.sku,
      p.categoria,
      p.stock,
      p.precio,
      (p.stock * p.precio).toFixed(2)
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `inventario_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto animate-in fade-in">
      {/* HEADER DASHBOARD */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Control de almacén
            </span>
            <span className="text-slate-400 flex items-center gap-1.5 px-1 matte-label">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            {criticalItemsCount > 0 ? (
              <span className="matte-header-badge !bg-rose-500/10 !text-rose-600 !border-rose-200/50 animate-pulse gap-1.5 shadow-sm">
                <AlertTriangle size={12} strokeWidth={2.5} /> Alerta: {criticalItemsCount} ítems críticos
              </span>
            ) : (
              <span className="matte-header-badge !bg-emerald-500/10 !text-emerald-600 !border-emerald-200/50 shadow-sm">
                Sistema optimizado
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            Inventario
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Control de productos y niveles de stock en tiempo real
          </p>
        </div>
        {user?.role?.toUpperCase() === 'ADMIN' && (
          <Button
            onClick={() => openModal('form')}
            icon={Plus}
            className="shadow-lg shadow-brand/10 px-6"
          >
            Añadir producto
          </Button>
        )}
      </header>

      <div className="flex flex-col-reverse lg:flex-row gap-8">
        {/* COLUMNA IZQUIERDA: LISTA DE PRODUCTOS */}
        <div className="lg:w-2/3 xl:w-3/4 flex flex-col gap-6">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
            <div className="relative w-full xl:max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar por nombre, SKU o categoría..."
                className="input-standard pl-10 h-12"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
              <div className="matte-tabs-group">
                {['todos', 'stock', 'bajo'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`matte-tab-item ${activeTab === tab ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
                  >
                    {tab === 'todos' ? 'Todos' : tab === 'stock' ? 'En stock' : 'Stock bajo'}
                  </button>
                ))}
              </div>

              <div className="view-toggle-container">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`view-toggle-btn ${viewMode === 'grid' ? 'view-toggle-btn-active' : 'view-toggle-btn-inactive'}`}
                >
                  <LayoutGrid size={18} />
                </button>
                <div className="view-toggle-divider" />
                <button
                  onClick={() => setViewMode('list')}
                  className={`view-toggle-btn ${viewMode === 'list' ? 'view-toggle-btn-active' : 'view-toggle-btn-inactive'}`}
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* CONTENEDOR DE PRODUCTOS */}
          <div
            className={`overflow-y-auto custom-scrollbar pr-2 h-[600px] xl:h-[650px] ${viewMode === 'list' ? "flex flex-col gap-3" : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-max"}`}
          >
            {filteredProducts.length > 0 ? (
              filteredProducts.map((producto) => (
                <InventoryCard key={producto.id} product={producto} viewMode={viewMode} />
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 bg-slate-50 rounded-system-card border-2 border-dashed border-slate-200 text-slate-400">
                <Package size={48} className="mb-4 opacity-20" />
                <p className="font-bold">No se encontraron productos</p>
                <p className="text-xs">Intenta con otro término de búsqueda</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:w-1/3 xl:w-1/4 flex flex-col gap-5">
          <div className="bg-[#0f1115] rounded-system-card p-6 border border-white/5 shadow-2xl relative overflow-hidden group hover:shadow-emerald-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer">
            {/* Subtle background glow */}
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

            <div className="flex justify-between items-start mb-6 relative z-10">
              <div className="w-10 h-10 rounded-system-card bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-sm group-hover:bg-emerald-500 group-hover:text-[#0f1115] transition-all duration-500">
                <ArrowUpRight size={20} strokeWidth={2.5} />
              </div>
              <span className="bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-system-card border border-emerald-500/20 matte-label">
                Resumen
              </span>
            </div>
            <h2 className="matte-card-title !text-white/40 mb-1 relative z-10 !px-0">Valor inventario</h2>
            <div className="text-3xl font-bold text-white relative z-10 flex items-baseline gap-1">
              <span className="text-emerald-400/60 font-medium">$</span>{totalValue.toLocaleString()}<span className="text-white/20 font-semibold text-xl">.00</span>
            </div>
          </div>

          {/* COMPACT TOTAL PRODUCTS CARD */}
          <div className="bg-white rounded-system-card p-4 border border-slate-200 shadow-sm flex items-center justify-between group hover:border-brand/30 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-system-card bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm group-hover:bg-blue-600 group-hover:text-white group-hover:scale-105 transition-all duration-300">
                <Package size={20} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="matte-card-title !px-0 leading-none mb-1">Total productos</h2>
                <div className="text-xl font-bold text-slate-900 leading-none">
                  {products.length} <span className="text-slate-400 font-bold ml-1 matte-label !inline">items</span>
                </div>
              </div>
            </div>
            <div className="p-1.5 rounded-system-card bg-slate-50 text-slate-300">
              <LayoutGrid size={14} />
            </div>
          </div>

          <div className="bg-[#121212] rounded-system-card p-6 border border-white/5 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-orange-600/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-orange-600/20 transition-colors"></div>
            <div className="flex items-center gap-3 mb-6 relative z-10">
              <div className="bg-orange-600 p-2.5 rounded-system-card shadow-lg shadow-orange-950/40">
                <AlertTriangle size={20} className="text-white" />
              </div>
              <h3 className="matte-card-title !text-white !px-0">Acción requerida</h3>
            </div>
            <div className="bg-[#1c1c1c] rounded-system-card p-5 mb-6 border border-white/5 relative z-10 shadow-inner">
              <div className="text-3xl font-bold text-orange-500 mb-1">{criticalItemsCount} Items</div>
              <p className="text-white/40 leading-relaxed matte-label block">
                Nivel de stock crítico <br /> o próximo a agotarse
              </p>
            </div>
            <button
              onClick={() => handleNavigation('reports')}
              className="w-full flex justify-center items-center gap-2 bg-white hover:bg-orange-600 text-slate-900 hover:text-white py-3.5 rounded-system-card text-xs font-bold transition-all shadow-xl group/btn relative z-10"
            >
              Ver reporte de suministro <ArrowRight size={14} className="text-orange-600 group-hover/btn:text-white transition-colors" />
            </button>
          </div>

          <div className="quick-action-card">
            <h3 className="matte-card-title !px-0 !mb-4">Acciones rápidas</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleNavigation('reports')}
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
