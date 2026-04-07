import React from 'react';
import {
  ArrowLeft, Edit3, User, MapPin, Phone,
  Mail, Calendar, Wallet, History, CreditCard,
  Printer, TrendingUp, DollarSign, ArrowRight,
  TrendingDown, Download
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { StatusBadge } from '../inventory/StatusBadge.jsx';
import { formatPrice, formatPriceVES } from '../../utils/formatters.js';
import { useMemo } from 'react';

export const ClientDetail = () => {
  const { 
    selectedClient: client, 
    setSelectedClient, 
    openModal, 
    transactions,
    fetchClientTransactions 
  } = useStore();

  React.useEffect(() => {
    if (client?.id) {
      fetchClientTransactions(client.id);
    }
  }, [client?.id, fetchClientTransactions]);

  if (!client) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center animate-pulse">
        <User className="mx-auto h-12 w-12 text-slate-300 mb-4" />
        <p className="text-slate-500 font-medium">Cargando cliente...</p>
      </div>
    </div>
  );

  const clientTransactions = transactions.filter(t => t.clientId === client.id);

  return (
    <div className="max-w-7xl mx-auto animate-in slide-in-from-right-4 duration-300">
      {/* HEADER DETALLE: Consistent with Dashboard Style */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
        <div className="flex items-center gap-5">
          <button
            onClick={() => setSelectedClient(null)}
            className="matte-btn-back"
          >
            <ArrowLeft size={22} className="matte-btn-back-icon" />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1.5 px-0.5">
              <span className="matte-label text-brand">Ficha de Cliente</span>
              <span className="text-slate-200">/</span>
              <span className="matte-label text-slate-400">{client.rif}</span>
            </div>
            <h1 className="matte-card-title !text-2xl md:!text-3xl !px-0 flex items-center gap-4">
              {client.nombre}
              <StatusBadge estado={client.estado} />
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Secondary Actions */}
          <button 
            onClick={() => openModal('clientStatement', client)}
            className="matte-btn-pill matte-btn-pill-secondary group"
          >
            <Download size={18} className="text-slate-400 group-hover:text-brand transition-colors" /> 
            <span className="text-sm">Exportar</span>
          </button>
          
          <button 
            className="matte-btn-pill matte-btn-pill-secondary group"
          >
            <Printer size={18} className="text-slate-400 group-hover:text-brand transition-colors" /> 
            <span className="text-sm">Imprimir</span>
          </button>

          {/* Universal Divider */}
          <div className="hidden sm:block w-px h-8 bg-slate-200 mx-1"></div>

          {/* Main Actions */}
          <button 
            onClick={() => openModal('clientForm', client, 'edit')} 
            className="matte-btn-pill matte-btn-pill-secondary group"
          >
            <Edit3 size={18} className="text-slate-400 group-hover:text-brand transition-colors" /> 
            <span className="text-sm">Editar</span>
          </button>

          <button 
            onClick={() => openModal('clientPayment', client)} 
            className="matte-btn-pill matte-btn-pill-primary"
          >
            <CreditCard size={18} /> 
            <span className="text-sm">Registrar Pago</span>
          </button>
        </div>
      </header>

      {/* 2-COLUMN DASHBOARD LAYOUT */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* MAIN COLUMN (LEFT): Account Movements and Activity */}
        <div className="lg:w-2/3 xl:w-3/4 flex flex-col gap-6">
          
          {/* MOVIMIENTOS CARD */}
          <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-4">
                <div className="bg-brand/5 p-3 rounded-system-card text-brand shadow-sm">
                  <History size={24} />
                </div>
                <div>
                  <h2 className="matte-card-title !text-lg">Movimientos de Cuenta</h2>
                  <p className="matte-label text-slate-500 mt-0.5">Últimas facturas y recibos de pago</p>
                </div>
              </div>
              <button 
                onClick={() => openModal('clientStatement', client)}
                className="matte-label text-slate-500 border border-slate-200 hover:bg-slate-50 px-4 py-2.5 rounded-system-card transition-colors flex items-center gap-2 shadow-sm bg-white"
              >
                Estado de cuenta <ArrowRight size={14} />
              </button>
            </div>

            <div className="overflow-x-auto w-full custom-scrollbar">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-50">
                    <th className="pb-4 pr-4 matte-label">Fecha</th>
                    <th className="pb-4 pr-4 matte-label">Documento / Ref</th>
                    <th className="pb-4 pr-4 matte-label">Monto</th>
                    <th className="pb-4 matte-label">Saldo Parcial</th>
                  </tr>
                </thead>
                <tbody>
                  {useMemo(() => {
                    const safeTransactions = Array.isArray(transactions) ? transactions : [];
                    return [...safeTransactions]
                      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
                      .slice(0, 10);
                  }, [transactions]).map((t, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 text-xs font-semibold text-slate-500 whitespace-nowrap">
                        {new Date(t.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                      </td>
                      <td className="py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-700 mb-0.5">{t.descripcion}</span>
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">{t.tipo}</span>
                        </div>
                      </td>
                      <td className="py-4">
                        <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                          t.tipo === 'VENTA' ? 'bg-orange-50 text-orange-600 border border-orange-100' : 
                          t.tipo === 'PAGO' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 
                          'bg-slate-50 text-slate-500 border border-slate-100'
                        }`}>
                          {t.tipo}
                        </span>
                      </td>
                      <td className={`py-4 text-sm font-bold text-right ${
                        t.tipo === 'VENTA' ? 'text-slate-700' : 'text-emerald-600'
                      }`}>
                        {formatPrice(t.monto)}
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-16 text-center">
                        <div className="flex flex-col items-center justify-center grayscale opacity-30">
                          <History size={48} className="text-slate-400 mb-4" />
                          <p className="text-slate-500 matte-label">Sin movimientos registrados</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* COMPORTAMIENTO & MÉTRICAS EXTRA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 mb-8">
                <div className="bg-blue-50 p-3 rounded-system-card text-blue-600"><TrendingUp size={20} /></div>
                <h3 className="matte-card-title">Comportamiento</h3>
              </div>
              <div className="bg-slate-50/50 p-5 rounded-system-card border border-slate-100">
                <div className="flex justify-between items-end mb-3">
                  <span className="matte-label text-slate-400">Frecuencia de Pagos</span>
                  <span className="text-sm font-bold text-emerald-600">85% Eficiencia</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[85%] rounded-full shadow-emerald-200"></div>
                </div>
              </div>
              <div className="mt-5 flex justify-between items-center px-1">
                <span className="text-xs font-medium text-slate-500">Días promedio de pago</span>
                <span className="text-xs font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-system-card">4 Días</span>
              </div>
            </div>

            <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-4 mb-4">
                   <div className="bg-amber-50 p-3 rounded-system-card text-amber-600"><Calendar size={20} /></div>
                   <h3 className="matte-card-title">Última Operación</h3>
                </div>
                <div className="flex items-center gap-4 py-2">
                  <div className="text-4xl font-bold text-slate-900er">{(client.ultimaCompra || 'N/A').split(' ')[1] || 'N/A'}</div>
                  <div>
                    <span className="matte-label text-slate-400 block">{(client.ultimaCompra || '').split(' ')[0] || ''}</span>
                    <span className="matte-label text-slate-600 block">Días transcurridos</span>
                  </div>
                </div>
              </div>
              <button className="w-full mt-6 py-3.5 rounded-system-card border-2 border-slate-100 matte-label text-slate-400 hover:border-brand/20 hover:text-brand hover:bg-brand/5 transition-all">
                Imprimir Historial
              </button>
            </div>
          </div>
        </div>

        {/* SIDEBAR COLUMN (RIGHT): Summary and Contact */}
        <div className="lg:w-1/3 xl:w-1/4 flex flex-col gap-6">
          
          {/* FINANCIAL SUMMARY */}
          <div className="bg-slate-900 rounded-system-card p-8 border border-slate-800 shadow-2xl text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-32 h-32 bg-brand/10 rounded-full blur-3xl opacity-50"></div>
            <div className="absolute bottom-0 left-0 -ml-12 -mb-12 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl opacity-50"></div>
            
            <div className="relative z-10">
              <div className="flex justify-between items-center mb-10">
                <div className="bg-white/10 p-3 rounded-system-card text-brand backdrop-blur-sm border border-white/5"><Wallet size={24} /></div>
                <span className="matte-label text-white/30 underline decoration-brand underline-offset-4">Finanzas</span>
              </div>

              <div className="mb-10">
                <span className="matte-label text-white/50 block mb-2 px-1">Saldo por Cobrar</span>
                <div className="flex flex-col gap-1">
                  <div className="text-4xl font-bold text-white">{formatPrice(client.saldo)}</div>
                  <div className="text-sm font-bold text-white/40">{formatPriceVES(client.saldo * (client.tasa || 60))}</div>
                </div>
              </div>

              <div className="space-y-6 pt-8 border-t border-white/10">
                <div className="flex justify-between items-center">
                  <span className="matte-label text-white/40">Total Facturado</span>
                  <div className="text-right">
                    <span className="text-sm font-bold text-white block">{formatPrice(client.totalCompras)}</span>
                    <span className="text-[10px] font-bold text-white/30 block">{formatPriceVES(client.totalCompras * (client.tasa || 60))}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="matte-label text-white/40">Límite Crédito</span>
                  <span className="text-sm font-bold text-emerald-400">$5,000.00</span>
                </div>
              </div>
            </div>
          </div>

          {/* CONTACT INFORMATION */}
          <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm relative overflow-hidden">
            <h3 className="matte-card-title !text-sm mb-8 flex items-center gap-3">
              <div className="w-1.5 h-1.5 bg-brand rounded-full"></div>
              Contacto
            </h3>
            
            <div className="space-y-8">
              <div className="flex items-start gap-5 group">
                <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:text-blue-500 group-hover:bg-blue-50 transition-all border border-slate-100"><Mail size={18} /></div>
                <div className="flex-1 overflow-hidden">
                  <span className="matte-label text-slate-400/80 block mb-1.5">Email Electrónico</span>
                  <span className="text-sm font-semibold text-slate-700 truncate block">{client.email}</span>
                </div>
              </div>

              <div className="flex items-start gap-5 group">
                <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:text-emerald-500 group-hover:bg-emerald-50 transition-all border border-slate-100"><Phone size={18} /></div>
                <div className="flex-1">
                  <span className="matte-label text-slate-400/80 block mb-1.5">Teléfono Principal</span>
                  <span className="text-sm font-semibold text-slate-700">{client.telefono}</span>
                </div>
              </div>

              <div className="flex items-start gap-5 group">
                <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:text-amber-500 group-hover:bg-amber-50 transition-all border border-slate-100"><MapPin size={18} /></div>
                <div className="flex-1">
                  <span className="matte-label text-slate-400/80 block mb-1.5">Dirección Fiscal</span>
                  <span className="text-xs font-medium text-slate-600 leading-relaxed block mt-0.5">{client.direccion}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
