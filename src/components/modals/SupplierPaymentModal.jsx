import React, { useState } from 'react';
import { X, DollarSign, Calendar, CreditCard, FileText, CheckCircle2, Landmark, Wallet } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';

export const SupplierPaymentModal = () => {
  const { modals, closeModal, selectedSupplier, createSupplierPayment } = useStore();
  const isOpen = modals.supplierPayment?.isOpen;
  const supplier = modals.supplierPayment?.supplier || selectedSupplier;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    monto: '',
    metodo: 'Transferencia',
    referencia: '',
    fecha: new Date().toISOString().split('T')[0],
    notas: ''
  });

  if (!isOpen || !supplier) return null;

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
      const result = await createSupplierPayment(supplier.id, {
        monto: parseFloat(formData.monto),
        metodoPago: formData.metodo,
        referencia: formData.referencia,
        notas: formData.notas,
        fecha: formData.fecha
      });

      if (result.success) {
        closeModal('supplierPayment');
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
      onClick={() => closeModal('supplierPayment')}
    >
      <div
        className="bg-slate-50 rounded-system-card w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-98 duration-100 border border-white/20"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500 text-white p-3 rounded-system-card shadow-lg shadow-emerald-500/20">
              <Wallet size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl">Registrar Pago a Proveedor</h3>
              <p className="matte-label text-slate-400 mt-1">{supplier.nombre}</p>
            </div>
          </div>
          <button
            onClick={() => closeModal('supplierPayment')}
            className="p-2 hover:bg-slate-50 rounded-system-card text-slate-400 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <form id="paymentForm" onSubmit={handleSubmit} className="space-y-8">
            {/* Amount Field */}
            <div className="bg-white p-6 rounded-system-card border border-emerald-100 shadow-sm shadow-emerald-500/5">
              <label className="matte-label text-emerald-600 mb-3 block font-bold">Monto del Pago ($)</label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300">
                  <DollarSign size={32} />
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
                  <span className="matte-label text-slate-400">Saldo pendiente</span>
                  <span className="text-sm font-bold text-slate-700">${typeof supplier.saldo === 'number' ? supplier.saldo.toFixed(2) : supplier.saldo}</span>
                </div>
                {formData.monto && (
                  <div className="flex flex-col items-end animate-in fade-in slide-in-from-right-2">
                    <span className="matte-label text-emerald-500">Nuevo saldo</span>
                    <span className="text-sm font-bold text-emerald-600">
                      ${((typeof supplier.saldo === 'number' ? supplier.saldo : parseFloat(String(supplier.saldo).replace('$', '').replace(',', '') || 0)) - parseFloat(formData.monto || 0)).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Grid for Method and Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-system-card border border-slate-200 shadow-sm">
              <Select
                label="Método de Pago"
                name="metodo"
                value={formData.metodo}
                onChange={handleChange}
                icon={Landmark}
                options={paymentMethods}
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
              <label className="matte-label text-slate-500 ml-1">Notas Adicionales</label>
              <textarea
                name="notas"
                rows="2"
                placeholder="Detalles sobre el pago al proveedor..."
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
            onClick={() => closeModal('supplierPayment')}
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
