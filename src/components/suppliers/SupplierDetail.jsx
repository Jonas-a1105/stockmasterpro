import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, Edit3, Truck, MapPin, Phone,
  Mail, Calendar, Wallet, History, 
  Printer, ArrowRight, Download, Briefcase,
  AlertCircle, Package
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { StatusBadge } from '../inventory/StatusBadge.jsx';
import { formatPrice, formatPriceVES } from '../../utils/formatters.js';
import { useMemo } from 'react';

export const SupplierDetail = () => {
  const { selectedSupplier: supplier, setSelectedSupplier, openModal } = useStore();
  const [purchases, setPurchases] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchPurchases = async () => {
    if (!supplier?.id) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/purchases/supplier/${supplier.id}`);
      const data = await res.json();
      setPurchases(data);
    } catch (err) {
      console.error('Error fetching purchases:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, [supplier?.id]);

  const sortedPurchases = useMemo(() => {
    const safePurchases = Array.isArray(purchases) ? purchases : [];
    return [...safePurchases].sort((a, b) => {
      const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
      const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
      return dateB - dateA;
    });
  }, [purchases]);

  if (!supplier) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center animate-pulse">
        <Truck className="mx-auto h-12 w-12 text-slate-300 mb-4" />
        <p className="text-slate-500 font-medium">Cargando proveedor...</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto animate-in slide-in-from-right-4 duration-300">
      {/* HEADER DETALLE */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
        <div className="flex items-center gap-5">
          <button
            onClick={() => setSelectedSupplier(null)}
            className="matte-btn-back"
          >
            <ArrowLeft size={22} className="matte-btn-back-icon" />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1.5 px-0.5">
              <span className="matte-label text-brand">Ficha de proveedor</span>
              <span className="text-slate-200">/</span>
              <span className="matte-label text-slate-400">{supplier.rif}</span>
            </div>
            <h1 className="matte-card-title !text-2xl md:!text-3xl !px-0 flex items-center gap-4">
              {supplier.nombre}
              <StatusBadge estado={supplier.estado} />
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Secondary Actions */}
          <button 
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
            onClick={() => openModal('supplierForm', supplier, 'edit')} 
            className="matte-btn-pill matte-btn-pill-secondary group"
          >
            <Edit3 size={18} className="text-slate-400 group-hover:text-brand transition-colors" /> 
            <span className="text-sm">Editar</span>
          </button>

          <button 
            onClick={() => openModal('supplierPayment', supplier)} 
            className="matte-btn-pill matte-btn-pill-primary bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20"
          >
            <Wallet size={18} /> 
            <span className="text-sm">Registrar Pago</span>
          </button>

          <button 
            onClick={() => openModal('orderForm', supplier)}
            className="matte-btn-pill matte-btn-pill-primary"
          >
            <Briefcase size={18} /> 
            <span className="text-sm">Nueva Orden</span>
          </button>
        </div>
      </header>

      {/* 2-COLUMN DASHBOARD LAYOUT */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* MAIN COLUMN (LEFT): History and Activity */}
        <div className="lg:w-2/3 xl:w-3/4 flex flex-col gap-6">
          
          {/* HISTORIAL CARD */}
          <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-4">
                <div className="bg-brand/5 p-3 rounded-system-card text-brand shadow-sm">
                  <History size={24} />
                </div>
                <div>
                  <h2 className="matte-card-title !text-lg text-slate-900">Historial de Compras</h2>
                  <p className="matte-label text-slate-500 mt-0.5">Últimas órdenes y suministros recibidos</p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto w-full custom-scrollbar">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-50">
                    <th className="pb-4 matte-label text-slate-400 pr-4">Id / fecha</th>
                    <th className="pb-4 matte-label text-slate-400 pr-4">Artículos</th>
                    <th className="pb-4 matte-label text-slate-400 pr-4 text-right">Total</th>
                    <th className="pb-4 matte-label text-slate-400 text-center">Estatus</th>
                    <th className="pb-4 matte-label text-slate-400 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50/60">
                  {isLoading ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center animate-pulse">
                        <div className="text-slate-300 matte-label">Cargando historial...</div>
                      </td>
                    </tr>
                  ) : sortedPurchases.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-16 text-center">
                        <div className="flex flex-col items-center justify-center grayscale opacity-30">
                          <History size={48} className="text-slate-400 mb-4" />
                          <p className="text-slate-500 matte-label">Sin compras recientes registradas</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    sortedPurchases.map(order => (
                      <tr key={order.id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 pr-4">
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-slate-700">ORD-{order.id.toString().padStart(4, '0')}</span>
                            <span className="matte-label text-slate-400">{order.fecha}</span>
                          </div>
                        </td>
                        <td className="py-4 pr-4">
                          <div className="flex -space-x-2">
                            {(order.items || []).slice(0, 3).map((item, idx) => (
                              <div key={idx} className="w-7 h-7 rounded-system-card bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm" title={item.productNombre}>
                                <Package size={14} />
                              </div>
                            ))}
                            {(order.items || []).length > 3 && (
                              <div className="w-7 h-7 rounded-system-card bg-slate-100 border border-slate-200 flex items-center justify-center matte-label text-slate-500 shadow-sm">
                                +{(order.items || []).length - 3}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-4 pr-4 text-right">
                          <div className="flex flex-col items-end">
                            <span className="text-sm font-semibold text-slate-800">{formatPrice(order.total)}</span>
                            <span className="text-[10px] font-bold text-slate-400">{formatPriceVES(order.total * (supplier.tasa || 60))}</span>
                          </div>
                        </td>
                        <td className="py-4 text-center">
                          <span className={`inline-flex items-center justify-center px-4 py-2 rounded-full text-xs font-bold ${
                            order.estado === 'RECIBIDO' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 
                            'bg-amber-50 text-amber-600 border border-amber-100'
                          }`}>
                            {order.estado}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <button className="p-2 text-slate-300 hover:text-brand hover:bg-brand/5 rounded-system-card transition-all">
                            <ArrowRight size={18} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* CATEGORIA & DESEMPEÑO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 mb-8">
                <div className="bg-blue-50 p-3 rounded-system-card text-blue-600"><Briefcase size={20} /></div>
                <h3 className="matte-card-title">Categoría de Suministro</h3>
              </div>
              <div className="bg-slate-50/50 p-5 rounded-system-card border border-slate-100 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700">{supplier.categoria}</span>
                <span className="matte-badge [--badge-bg:theme(colors.blue.50)] [--badge-text:theme(colors.blue.600)] [--badge-border:theme(colors.blue.100)]">Preferencial</span>
              </div>
              <div className="mt-8">
                <p className="text-xs font-medium text-slate-500 leading-relaxed italic">
                  "{supplier.notas || 'Sin notas adicionales sobre este proveedor.'}"
                </p>
              </div>
            </div>

            <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-4 mb-4">
                   <div className="bg-amber-50 p-3 rounded-system-card text-amber-600"><Calendar size={20} /></div>
                   <h3 className="matte-card-title">Registro en Sistema</h3>
                </div>
                <div className="flex items-center gap-4 py-2">
                  <div className="text-4xl font-bold text-slate-900">Oct</div>
                  <div>
                    <span className="matte-label text-slate-400 block">2023</span>
                    <span className="matte-label text-slate-600 block">Fecha de alta</span>
                  </div>
                </div>
              </div>
              <button className="w-full mt-6 py-3.5 rounded-system-card border-2 border-slate-100 text-slate-400 hover:border-brand/20 hover:text-brand hover:bg-brand/5 transition-all matte-label">
                Ver Ficha Técnica
              </button>
            </div>
          </div>
        </div>

        {/* SIDEBAR COLUMN (RIGHT): Summary and Contact */}
        <div className="lg:w-1/3 xl:w-1/4 flex flex-col gap-6">
          
          {/* CONTACT INFORMATION */}
          <div className="bg-white rounded-system-card p-8 border border-slate-200 shadow-sm relative overflow-hidden">
            <h3 className="matte-card-title !text-sm mb-8 flex items-center gap-3">
              <div className="w-1.5 h-1.5 bg-brand rounded-full"></div>
              Contacto de ventas
            </h3>
            
            <div className="space-y-8">
              <div className="flex items-start gap-5 group">
                <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:text-blue-500 group-hover:bg-blue-50 transition-all border border-slate-100"><Mail size={18} /></div>
                <div className="flex-1 overflow-hidden">
                  <span className="matte-label text-slate-400/80 block mb-1.5">Email de pedidos</span>
                  <span className="text-sm font-semibold text-slate-700 truncate block">{supplier.email || 'No registrado'}</span>
                </div>
              </div>

              <div className="flex items-start gap-5 group">
                <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:text-emerald-500 group-hover:bg-emerald-50 transition-all border border-slate-100"><Phone size={18} /></div>
                <div className="flex-1">
                  <span className="matte-label text-slate-400/80 block mb-1.5">Teléfono local</span>
                  <span className="text-sm font-semibold text-slate-700">{supplier.telefono || 'No registrado'}</span>
                </div>
              </div>

              <div className="flex items-start gap-5 group">
                <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:text-amber-500 group-hover:bg-amber-50 transition-all border border-slate-100"><MapPin size={18} /></div>
                <div className="flex-1">
                  <span className="matte-label text-slate-400/80 block mb-1.5">Dirección principal</span>
                  <span className="text-xs font-medium text-slate-600 leading-relaxed block mt-0.5">{supplier.direccion || 'No registrada'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-system-card p-8 border border-slate-800 shadow-2xl text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-32 h-32 bg-brand/10 rounded-full blur-3xl opacity-50"></div>
            <div className="relative z-10 text-center py-4">
              <span className="matte-label text-white/40 block mb-4">Estatus comercial</span>
              <div className="matte-badge [--badge-bg:theme(colors.emerald.500/0.2)] [--badge-text:theme(colors.emerald.400)] [--badge-border:theme(colors.emerald.500/0.3)] !text-sm px-4 py-2">
                Solvente
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
