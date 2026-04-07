import React from 'react';
import {
  Plus, Search, LayoutGrid, List, Truck,
  Package, ArrowRight, FileText, Download, UserCheck, Calendar, ChevronRight
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { SupplierCard } from './SupplierCard.jsx';
import { formatPrice, formatDateLong } from '../../utils/formatters.js';
import { Button } from '../ui/Button.jsx';

export const SuppliersDashboard = () => {
  const {
    suppliers, activeSupplierTab, setActiveSupplierTab,
    viewMode, setViewMode, openModal, setActiveModule
  } = useStore();

  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredSuppliers = React.useMemo(() => {
    return suppliers.filter(s => {
      const matchesTab = activeSupplierTab === 'todos' || s.estado.toLowerCase() === activeSupplierTab;
      const matchesSearch = s.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.rif?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.categoria?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [suppliers, activeSupplierTab, searchTerm]);

  const handleExport = () => {
    const headers = ['Nombre', 'RIF', 'Teléfono', 'Categoría', 'Suministrado', 'Estado'];
    const rows = filteredSuppliers.map(s => [
      s.nombre,
      s.rif || 'N/A',
      s.telefono || 'N/A',
      s.categoria || 'N/A',
      s.totalSuministrado || 0,
      s.estado
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `proveedores_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Stats calculation
  const totalSuppliers = suppliers.length;
  const activeSuppliers = suppliers.filter(s => s.estado === 'ACTIVO').length;
  const totalSupplyValue = suppliers.reduce((acc, s) => acc + (s.totalSuministrado || 0), 0);

  return (
    <div className="max-w-7xl mx-auto animate-in fade-in">
      {/* HEADER DASHBOARD */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Socios estratégicos
            </span>
            <span className="matte-label text-slate-400 flex items-center gap-1.5 px-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.orange.50/0.5)] [--badge-text:theme(colors.orange.600)] [--badge-border:theme(colors.orange.100/0.5)]">
              {totalSuppliers} Aliados
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.slate.50/0.5)] [--badge-text:theme(colors.slate.600)] [--badge-border:theme(colors.slate.200/0.5)] flex items-center gap-1.5 font-mono">
              {new Set(suppliers.map(s => s.categoria)).size} Categorías
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Proveedores
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Gestiona tus proveedores de productos y suministros
          </p>
        </div>
        <Button
          onClick={() => openModal('supplierForm')}
          variant="primary"
          icon={Plus}
          className="shadow-lg shadow-brand/20 px-6 py-2.5"
        >
          Nuevo Proveedor
        </Button>
      </header>

      <div className="flex flex-col-reverse lg:flex-row gap-8">
        {/* COLUMNA IZQUIERDA: LISTA DE PROVEEDORES */}
        <div className="lg:w-2/3 xl:w-3/4 flex flex-col gap-6">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
            <div className="relative w-full xl:max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar por nombre, RIF o categoría..."
                className="input-standard pl-10 h-12"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && filteredSuppliers.length === 0 && (
                <p className="absolute -bottom-6 left-2 text-[10px] text-rose-500 font-bold animate-pulse">
                  No se hallaron resultados para "{searchTerm}"
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
              <div className="matte-tabs-group">
                {['todos', 'activo', 'inactivo'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveSupplierTab(tab)}
                    className={`matte-tab-item ${activeSupplierTab === tab ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
                  >
                    {tab === 'todos' ? 'Todos' : tab === 'activo' ? 'Activos' : 'Inactivos'}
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

          {/* CONTENEDOR DE PROVEEDORES */}
          <div
            className={`overflow-y-auto custom-scrollbar pr-2 h-[600px] xl:h-[650px] ${viewMode === 'list' ? "flex flex-col gap-3" : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-max"}`}
          >
            {filteredSuppliers.map((supplier) => (
              <SupplierCard key={supplier.id} supplier={supplier} viewMode={viewMode} />
            ))}
            {filteredSuppliers.length === 0 && (
              <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-300 gap-4">
                <div className="p-6 rounded-full bg-slate-50">
                  <Search size={48} className="opacity-20" />
                </div>
                <p className="font-semibold text-slate-400">No hay proveedores que coincidan con la búsqueda.</p>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA: SIDEBAR DE RESUMEN */}
        <div className="lg:w-1/3 xl:w-1/4 flex flex-col gap-6">
          <div className="bg-slate-50/50 rounded-system-card p-6 border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="w-10 h-10 rounded-system-card bg-white border border-slate-100 flex items-center justify-center text-brand shadow-sm">
                <Package size={20} strokeWidth={2.5} />
              </div>
              <span className="bg-white text-slate-500 px-2.5 py-1 rounded-system-card border border-slate-200 matte-label">
                Resumen
              </span>
            </div>
            <h2 className="matte-card-title !px-0 !mb-1 !text-slate-500">Volumen de suministro</h2>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {formatPrice(totalSupplyValue)}
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-brand">
              <span>{activeSuppliers} Activos</span>
              <span className="text-slate-400 text-xs font-medium">de {totalSuppliers} totales</span>
            </div>
          </div>

          <div className="bg-slate-100/50 rounded-system-card p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-white p-2 rounded-system-card shadow-sm border border-slate-200/50">
                <Truck size={20} className="text-brand" />
              </div>
              <h3 className="matte-card-title !px-0 !mb-0 !text-slate-800">Logística</h3>
            </div>
            <div className="bg-white rounded-system-card p-4 mb-5 border border-slate-200 shadow-sm">
              <div className="text-2xl font-bold text-slate-900 mb-1">{totalSuppliers} Aliados</div>
              <p className="text-xs font-medium text-slate-500 leading-relaxed">
                Gestión centralizada de todos tus proveedores para una reposición eficiente.
              </p>
            </div>
          </div>

          <div className="quick-action-card">
            <h3 className="matte-card-title !px-0 !mb-4">Accesos Rápidos</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={handleExport}
                className="quick-action-item group"
              >
                <div className="flex items-center gap-3">
                  <div className="quick-action-icon">
                    <Download size={16} />
                  </div>
                  <span className="quick-action-text">Exportar CSV</span>
                </div>
                <ChevronRight size={14} className="quick-action-chevron" />
              </button>
              <button
                onClick={() => setActiveModule('movements')}
                className="quick-action-item group"
              >
                <div className="flex items-center gap-3">
                  <div className="quick-action-icon">
                    <FileText size={16} />
                  </div>
                  <span className="quick-action-text">Historial</span>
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
