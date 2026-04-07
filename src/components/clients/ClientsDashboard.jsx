import React, { useState, useMemo } from 'react';
import { Search, UserPlus, Plus, Mail, Phone, MapPin, MoreVertical, Edit2, Trash2, LayoutGrid, List, Users, Wallet, ArrowRight, FileText, Download, Calendar, ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { useStore } from '../../store/useStore.js';
import { ClientCard } from './ClientCard.jsx';
import { formatDateLong } from '../../utils/formatters.js';

export const ClientsDashboard = () => {
  const { clients, activeClientTab, setActiveClientTab, viewMode, setViewMode, openModal, setActiveModule } = useStore();
  const [searchTerm, setSearchTerm] = useState('');

  // Filtering logic
  const filteredClients = useMemo(() => {
    return clients.filter(c => {
      const matchesSearch =
        c.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.rif?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const statusMatch = activeClientTab === 'todos' || c.estado?.toLowerCase() === activeClientTab;

      return matchesSearch && statusMatch;
    });
  }, [clients, searchTerm, activeClientTab]);

  // Stats calculation
  const totalClients = clients.length;
  const pendingClients = clients.filter(c => c.estado === 'PENDIENTE').length;
  const totalDebt = clients.reduce((acc, c) => {
    const val = typeof c.saldo === 'number' ? c.saldo : parseFloat(String(c.saldo).replace('$', '').replace(',', ''));
    return acc + (isNaN(val) ? 0 : val);
  }, 0);

  const handleExport = () => {
    const headers = ['ID', 'Nombre', 'RIF', 'Email', 'Teléfono', 'Estado', 'Saldo'];
    const rows = filteredClients.map(c => [
      c.id,
      c.nombre,
      c.rif,
      c.email,
      c.telefono,
      c.estado,
      c.saldo
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `clientes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalBalance = clients.reduce((acc, c) => acc + (c.balance || 0), 0);

  return (
    <div className="max-w-7xl mx-auto animate-in fade-in">
      {/* HEADER DASHBOARD */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Relaciones con clientes
            </span>
            <span className="text-slate-400 flex items-center gap-1.5 px-1 matte-label">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Clientes
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Administra tu cartera de clientes y cuentas por cobrar
          </p>
        </div>
        <Button
          onClick={() => openModal('clientForm')}
          variant="primary"
          icon={UserPlus}
          className="shadow-lg shadow-brand/20 px-6 py-2.5"
        >
          Nuevo Cliente
        </Button>
      </header>

      <div className="flex flex-col-reverse lg:flex-row gap-8">
        {/* COLUMNA IZQUIERDA: LISTA DE CLIENTES */}
        <div className="lg:w-2/3 xl:w-3/4 flex flex-col gap-6">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
            <div className="relative w-full xl:max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar por nombre, RIF o email..."
                className="input-standard pl-10 h-12"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
              <div className="matte-tabs-group">
                {['todos', 'al dia', 'pendiente'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveClientTab(tab)}
                    className={`matte-tab-item ${activeClientTab === tab ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
                  >
                    {tab === 'todos' ? 'Todos' : tab === 'al dia' ? 'Al día' : 'Pendientes'}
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

          {/* CONTENEDOR DE CLIENTES */}
          <div
            className={`overflow-y-auto custom-scrollbar pr-2 h-[600px] xl:h-[650px] ${viewMode === 'list' ? "flex flex-col gap-3" : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-max"}`}
          >
            {filteredClients.length > 0 ? (
              filteredClients.map((client) => (
                <ClientCard key={client.id} client={client} viewMode={viewMode} />
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 bg-slate-50 rounded-system-card border-2 border-dashed border-slate-200 text-slate-400">
                <Users size={48} className="mb-4 opacity-20" />
                <p className="font-bold">No se encontraron clientes</p>
                <p className="text-xs">Intenta con otro término de búsqueda</p>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA: SIDEBAR DE RESUMEN */}
        <div className="lg:w-1/3 xl:w-1/4 flex flex-col gap-6">
          <div className="bg-slate-50/50 rounded-system-card p-6 border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="w-10 h-10 rounded-system-card bg-white border border-slate-100 flex items-center justify-center text-brand shadow-sm">
                <Wallet size={20} strokeWidth={2.5} />
              </div>
              <span className="bg-white text-slate-500 px-2.5 py-1 rounded-system-card border border-slate-200 matte-label">
                Resumen
              </span>
            </div>
            <h2 className="matte-card-title !px-0 !mb-1 !text-slate-500">Cuentas por cobrar</h2>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              ${totalDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-brand">
              <span>{pendingClients} Clientes</span>
              <span className="text-slate-400 text-xs font-medium">con saldo pendiente</span>
            </div>
          </div>

          <div className="bg-slate-100/50 rounded-system-card p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-white p-2 rounded-system-card shadow-sm border border-slate-200/50">
                <Users size={20} className="text-brand" />
              </div>
              <h3 className="matte-card-title !px-0 !mb-0 !text-slate-800">Crecimiento</h3>
            </div>
            <div className="bg-white rounded-system-card p-4 mb-5 border border-slate-200 shadow-sm">
              <div className="text-2xl font-bold text-slate-900 mb-1">{totalClients} Totales</div>
              <p className="text-xs font-medium text-slate-500 leading-relaxed">
                Visualiza el rendimiento de cobranzas en el panel analítico.
              </p>
            </div>
            <button
              onClick={() => setActiveModule('reports')}
              className="w-full flex justify-center items-center gap-2 bg-brand/5 hover:bg-brand/10 text-brand border border-brand/10 px-4 py-3 rounded-system-card text-sm font-semibold transition-colors shadow-sm"
            >
              Ver Gráficas <ArrowRight size={16} />
            </button>
          </div>

          <div className="quick-action-card">
            <h3 className="matte-card-title !px-0 !mb-4">Accesos Rápidos</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setActiveModule('reports')}
                className="quick-action-item group"
              >
                <div className="flex items-center gap-3">
                  <div className="quick-action-icon">
                    <FileText size={16} />
                  </div>
                  <span className="quick-action-text">Estados de Cuenta</span>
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
                  <span className="quick-action-text">Exportar Listado</span>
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
