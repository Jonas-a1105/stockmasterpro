import React, { useState } from 'react';
import { X, DollarSign, Calendar, CreditCard, FileText, CheckCircle2, Landmark, Smartphone, Banknote, ReceiptText, QrCode } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';

export const ClientPaymentModal = () => {
  const { modals, closeModal, selectedClient, createClientPayment } = useStore();
  const isOpen = modals.clientPayment?.isOpen;
  const client = modals.clientPayment?.client || selectedClient;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    monto: '',
    metodo: 'Transferencia',
    referencia: '',
    fecha: new Date().toISOString().split('T')[0],
    notas: ''
  });

  if (!isOpen || !client) return null;

  const paymentMethods = [
    { label: 'Transferencia', value: 'Transferencia' },
    { label: 'Pago Móvil', value: 'Pago Móvil' },
    { label: 'Divisas (Efectivo)', value: 'Divisas (Efectivo)' },
    { label: 'Zelle', value: 'Zelle' },
    { label: 'Punto de Venta', value: 'Punto de Venta' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await createClientPayment(client.id, {
        monto: parseFloat(formData.monto),
        metodoPago: formData.metodo,
        referencia: formData.referencia,
        notas: formData.notas,
        fecha: formData.fecha
      });

      if (result.success) {
        closeModal('clientPayment');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
      onClick={() => closeModal('clientPayment')}
    >
      <div
        className="bg-slate-50 rounded-system-card w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-98 duration-100 border border-white/20"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500 text-white p-3 rounded-system-card shadow-lg shadow-emerald-500/20">
              <CreditCard size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl">Registrar Pago</h3>
              <p className="matte-label text-slate-400 mt-1">{client.nombre}</p>
            </div>
          </div>
          <button
            onClick={() => closeModal('clientPayment')}
            className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar gpu-scroll space-y-8">
          <form id="paymentForm" onSubmit={handleSubmit} className="space-y-8">

            {/* Amount Field - Keeping it prominent but aligned styles */}
            <div className="bg-white p-8 rounded-system-card border border-slate-200 shadow-sm space-y-4">
              <label className="matte-label text-slate-500 ml-1">Monto a Recibir</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 group-focus-within:text-emerald-600 transition-colors duration-200">
                  <DollarSign size={28} strokeWidth={3} />
                </div>
                <input
                  type="number"
                  step="0.01"
                  required
                  name="monto"
                  placeholder="0.00"
                  className="w-full bg-slate-50 border border-slate-200 rounded-system-card py-5 pl-14 pr-6 text-4xl font-bold text-slate-800 outline-none transition-all duration-200 hover:border-emerald-400/40 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white focus:border-emerald-500 placeholder:text-slate-200"
                  value={formData.monto}
                  onChange={handleChange}
                  autoFocus
                />
              </div>
              <div className="flex justify-between px-2 pt-2 border-t border-slate-50 mt-4">
                <div className="flex flex-col">
                  <span className="matte-label text-slate-400">Saldo actual</span>
                  <span className="text-sm font-bold text-slate-700">${typeof client.saldo === 'number' ? client.saldo.toFixed(2) : client.saldo}</span>
                </div>
                {formData.monto && (
                  <div className="flex flex-col items-end animate-in fade-in slide-in-from-right-2">
                    <span className="matte-label text-emerald-500">Nuevo saldo</span>
                    <span className="text-sm font-bold text-emerald-600">
                      ${((typeof client.saldo === 'number' ? client.saldo : parseFloat(String(client.saldo).replace('$', '').replace(',', '') || 0)) - parseFloat(formData.monto || 0)).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Grid for Method and Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-system-card border border-slate-200 shadow-sm relative overflow-visible">
              <Select
                label="Método de Pago"
                name="metodo"
                value={formData.metodo}
                onChange={handleChange}
                icon={Landmark}
                options={paymentMethods}
                className="relative z-50"
              />
              <Input
                label="Fecha de Operación"
                type="date"
                name="fecha"
                value={formData.fecha}
                onChange={handleChange}
                icon={Calendar}
              />
              <Input
                className="md:col-span-2"
                label="Referencia / Comprobante"
                placeholder="Nº de confirmación o referencia"
                name="referencia"
                value={formData.referencia}
                onChange={handleChange}
                icon={FileText}
              />
            </div>

            {/* Observations */}
            <div className="bg-white p-6 rounded-system-card border border-slate-200 shadow-sm space-y-4">
              <label className="matte-label text-slate-500 ml-1">Observaciones Internas</label>
              <textarea
                name="notas"
                rows="2"
                placeholder="Detalles adicionales del pago..."
                className="w-full bg-slate-50 border border-slate-200 rounded-system-card p-4 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all outline-none resize-none hover:bg-white"
                value={formData.notas}
                onChange={handleChange}
              />
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-slate-200 flex gap-4 bg-white shrink-0">
          <Button
            variant="secondary"
            onClick={() => closeModal('clientPayment')}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            form="paymentForm"
            type="submit"
            className="flex-[2] py-4 bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20"
            icon={isSubmitting ? null : CheckCircle2}
            disabled={isSubmitting}
            isLoading={isSubmitting}
          >
            {isSubmitting ? 'Procesando...' : 'Confirmar Pago'}
          </Button>
        </div>
      </div>
    </div>
  );
};
