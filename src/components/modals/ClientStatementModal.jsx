import React from 'react';
import { X, FileText, Download, Printer, ArrowUpRight, ArrowDownRight, History } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { formatPrice } from '../../utils/formatters.js';

export const ClientStatementModal = () => {
  const { modals, closeModal, selectedClient, transactions } = useStore();
  const isOpen = modals.clientStatement?.isOpen;
  const client = modals.clientStatement?.client || selectedClient;

  if (!isOpen || !client) return null;

  const clientTransactions = transactions.filter(t => t.clientId === client.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity animate-in fade-in duration-100"
        onClick={() => closeModal('clientStatement')}
      />

      {/* Modal Content */}
      <div className="relative w-full max-w-4xl bg-white rounded-system-card shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-98 duration-100 flex flex-col h-[85vh]">

        {/* Header */}
        <div className="p-6 sm:p-10 border-b border-slate-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-50/30">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-system-card bg-brand text-white flex items-center justify-center shadow-xl shadow-brand/20">
              <History size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 leading-none">Estado de Cuenta</h2>
              <p className="text-sm font-medium text-slate-500 mt-1">{client.nombre}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button className="flex-1 md:flex-none p-3 rounded-system-card bg-white border border-slate-200 text-slate-600 hover:text-brand hover:border-brand/30 transition-all flex items-center justify-center gap-2 shadow-sm">
              <Printer size={18} /> <span className="text-sm font-bold">Imprimir</span>
            </button>
            <button className="flex-1 md:flex-none p-3 rounded-system-card bg-brand text-white hover:bg-brand-dark transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand/20">
              <Download size={18} /> <span className="text-sm font-bold">PDF</span>
            </button>
            <button
              onClick={() => closeModal('clientStatement')}
              className="p-3 rounded-system-card bg-slate-100 text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-all ml-1"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-10">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
            <div className="bg-slate-50 p-5 rounded-system-card border border-slate-100">
              <span className="matte-label text-slate-400 block mb-1">Total Facturado</span>
              <div className="text-xl font-bold text-slate-900">$12,400.00</div>
            </div>
            <div className="bg-emerald-50/50 p-5 rounded-system-card border border-emerald-100">
              <span className="matte-label text-emerald-600 block mb-1">Pagos Recibidos</span>
              <div className="text-xl font-bold text-emerald-700">$11,279.50</div>
            </div>
            <div className="bg-brand/5 p-5 rounded-system-card border border-brand/10">
              <span className="matte-label text-brand block mb-1">Saldo Final</span>
              <div className="text-2xl font-bold text-brand">{formatPrice(client.saldo)}</div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="w-full text-left">
            <h3 className="matte-label text-slate-400 mb-6 px-2">Movimientos Registrados</h3>
            <div className="overflow-x-auto rounded-system-card border border-slate-100 shadow-sm bg-white">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50/80">
                    <th className="px-6 py-4 matte-label text-slate-500">Fecha</th>
                    <th className="px-6 py-4 matte-label text-slate-500">Descripción</th>
                    <th className="px-6 py-4 matte-label text-slate-500">Tipo</th>
                    <th className="px-6 py-4 matte-label text-slate-500 text-right">Monto</th>
                    <th className="px-6 py-4 matte-label text-slate-500 text-right">Saldo Parcial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {clientTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${t.tipo === 'Pago' ? 'bg-emerald-400' : 'bg-blue-400'}`}></div>
                          <span className="text-sm font-semibold text-slate-600">{t.fecha}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-slate-800">{t.desc}</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-2.5 py-1 rounded-system-card matte-badge ${t.tipo === 'Pago' ? '[--badge-bg:theme(colors.emerald.100)] [--badge-text:theme(colors.emerald.700)] [--badge-border:theme(colors.emerald.200)]' :
                            '[--badge-bg:theme(colors.blue.100)] [--badge-text:theme(colors.blue.700)] [--badge-border:theme(colors.blue.200)]'
                          }`}>
                          {t.tipo.charAt(0).toUpperCase() + t.tipo.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td className={`px-6 py-5 text-right font-bold text-sm ${t.monto.includes('-') ? 'text-emerald-600' : 'text-slate-800'}`}>
                        {t.monto}
                      </td>
                      <td className="px-6 py-5 text-right font-bold text-slate-900 bg-slate-50/20">
                        {t.saldo}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {clientTransactions.length === 0 && (
              <div className="py-20 flex flex-col items-center justify-center bg-slate-50/50 rounded-system-card border border-dashed border-slate-200 mt-4">
                <FileText size={48} className="text-slate-200 mb-4" />
                <p className="text-slate-400 matte-label">No hay movimientos registrados</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 bg-white border-t border-slate-50 flex justify-between items-center">
          <p className="matte-label text-slate-400">
            Generado automáticamente por <span className="text-brand">StockMaster Pro v2026</span>
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <ArrowUpRight size={14} className="text-blue-500" />
              <span className="matte-label text-slate-600">Facturas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ArrowDownRight size={14} className="text-emerald-500" />
              <span className="matte-label text-slate-600">Pagos</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
