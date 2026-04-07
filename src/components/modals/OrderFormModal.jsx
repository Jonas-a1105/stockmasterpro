import React, { useState, useMemo } from 'react';
import {
  X, Briefcase, Search, Plus, Trash2,
  Package, DollarSign, Calculator, Info,
  AlertCircle, ChevronDown, CheckCircle,
  Truck, ArrowRight
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';

export const OrderFormModal = () => {
  const orderModal = useStore(state => state.modals.orderForm);
  const products = useStore(state => state.products);
  const { closeModal, createPurchase, openConfirmModal } = useStore();
  const { isOpen, supplier } = orderModal;

  const [selectedSupplierId, setSelectedSupplierId] = useState(supplier?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  const [metodoPago, setMetodoPago] = useState('TRANSFERENCIA');
  const [referencia, setReferencia] = useState('');
  const [notas, setNotas] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const suppliers = useStore(state => state.suppliers);

  // Update selected supplier if the prop changes
  React.useEffect(() => {
    if (supplier) setSelectedSupplierId(supplier.id);
  }, [supplier]);

  // Filter products based on search
  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const term = searchTerm.toLowerCase();
    return products.filter(p =>
      p.nombre.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term)
    ).slice(0, 5);
  }, [searchTerm, products]);

  const addItem = (product) => {
    const existing = selectedItems.find(item => item.id === product.id);
    if (existing) return;

    setSelectedItems([...selectedItems, {
      id: product.id,
      nombre: product.nombre,
      sku: product.sku,
      costo: product.costo?.toString() || '0',
      cantidad: '1',
      unidad: product.unidad
    }]);
    setSearchTerm('');
  };

  const removeItem = (id) => {
    setSelectedItems(selectedItems.filter(item => item.id !== id));
  };

  const updateItem = (id, field, value) => {
    setSelectedItems(selectedItems.map(item =>
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const totals = useMemo(() => {
    const subtotal = selectedItems.reduce((acc, item) => {
      const q = parseFloat(item.cantidad) || 0;
      const c = parseFloat(item.costo) || 0;
      return acc + (q * c);
    }, 0);
    const iva = subtotal * 0.16;
    const total = subtotal + iva;
    return { subtotal, iva, total };
  }, [selectedItems]);

  const handleSubmit = async () => {
    if (selectedItems.length === 0 || !selectedSupplierId) return;

    // Sanitize items for the backend
    const sanitizedItems = selectedItems.map(item => ({
      ...item,
      cantidad: parseFloat(item.cantidad) || 0,
      costo: parseFloat(item.costo) || 0
    }));

    const orderData = {
      supplierId: selectedSupplierId,
      items: sanitizedItems,
      total: totals.total,
      metodoPago,
      referencia,
      notas
    };

    openConfirmModal({
      title: 'Confirmar Orden',
      message: `¿Estás seguro de que deseas procesar esta orden de compra por un total de $${totals.total.toFixed(2)}? El stock se actualizará automáticamente.`,
      type: 'info',
      onConfirm: async () => {
        setIsSubmitting(true);
        const result = await createPurchase(orderData);
        setIsSubmitting(false);
        if (result.success) {
          closeModal('orderForm');
        }
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
      onClick={() => closeModal('orderForm')}
    >
      <div
        className="bg-slate-50 rounded-system-card w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-98 duration-100"
        onClick={e => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="px-8 py-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500 text-white p-3 rounded-system-card shadow-lg shadow-emerald-500/20">
              <Briefcase size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl">Nueva Orden de Compra</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-slate-400 matte-label">
                  Proveedor:
                </p>
                {supplier ? (
                  <span className="text-brand matte-label">{supplier.nombre}</span>
                ) : (
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    className="text-brand matte-label bg-transparent border-none focus:ring-0 p-0 cursor-pointer hover:underline"
                  >
                    <option value="">Seleccionar Proveedor...</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.nombre}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
          <button onClick={() => closeModal('orderForm')} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row p-8 gap-8 overflow-y-auto custom-scrollbar">

          {/* LEFT: Product Selection and List */}
          <div className="flex-1 space-y-6">
            {/* Search Section */}
            <div className="relative">
              <label className="text-slate-500 matte-label mb-2 block ml-1">Buscar productos</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand transition-colors">
                  <Search size={20} />
                </div>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nombre, SKU o código..."
                  className="w-full bg-white border border-slate-200 rounded-system-card py-4 pl-12 pr-4 text-sm focus:outline-none focus:ring-4 focus:ring-brand/10 focus:border-brand transition-all font-medium placeholder:text-slate-300"
                />
              </div>

              {/* Search Results Dropdown */}
              {filteredProducts.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-system-card shadow-xl z-20 overflow-hidden animate-in slide-in-from-top-2 duration-200">
                  <div className="p-2 space-y-1">
                    {filteredProducts.map(p => (
                      <button
                        key={p.id}
                        onClick={() => addItem(p)}
                        className="w-full text-left p-3 rounded-system-card hover:bg-brand/5 flex items-center justify-between group transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {p.img ? (
                            <img src={p.img} alt="" className="w-10 h-10 rounded-system-card object-cover" />
                          ) : (
                            <div className="w-10 h-10 bg-slate-100 rounded-system-card flex items-center justify-center text-slate-400"><Package size={18} /></div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-slate-700">{p.nombre}</p>
                            <p className="text-slate-400 matte-label">{p.sku} • Stock: {p.stock}</p>
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-system-card text-slate-300 group-hover:bg-brand group-hover:text-white transition-all">
                          <Plus size={16} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Items List */}
            <div className="space-y-3">
              <label className="text-slate-500 matte-label mb-2 block ml-1">Productos en la orden</label>

              {selectedItems.length === 0 ? (
                <div className="border-2 border-dashed border-slate-200 rounded-system-card p-12 text-center">
                  <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                    <Package size={32} />
                  </div>
                  <p className="text-slate-400 text-sm font-medium">No has añadido productos aún.<br />Busca arriba para comenzar.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedItems.map(item => (
                    <div key={item.id} className="bg-white border border-slate-200 rounded-system-card p-5 flex flex-col sm:flex-row items-center gap-6 group hover:border-brand/40 transition-all shadow-sm">
                      <div className="flex-1 flex items-center gap-4 w-full">
                        <div className="bg-slate-50 p-3 rounded-system-card text-slate-400 group-hover:bg-brand/5 group-hover:text-brand transition-all shrink-0">
                          <Package size={22} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-700 truncate">{item.nombre}</p>
                          <p className="text-slate-400 matte-label">{item.sku}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 w-full sm:w-auto mt-2 sm:mt-0">
                        <div className="flex flex-col gap-1 w-24">
                          <span className="text-slate-400 matte-label pl-1">Cantidad</span>
                          <input
                            type="text"
                            value={item.cantidad}
                            onChange={(e) => updateItem(item.id, 'cantidad', e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-system-card px-2 py-1.5 text-center text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                          />
                        </div>
                        <div className="flex flex-col gap-1 w-32">
                          <span className="text-slate-400 matte-label pl-1">Costo unit. ($)</span>
                          <input
                            type="text"
                            value={item.costo}
                            onChange={(e) => updateItem(item.id, 'costo', e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-system-card px-2 py-1.5 text-center text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                          />
                        </div>
                        <div className="flex flex-col gap-1 w-28 text-right shrink-0">
                          <span className="text-slate-400 matte-label pr-1">Subtotal</span>
                          <div className="h-9 flex items-center justify-end px-2 text-base font-bold text-slate-800">
                            ${((parseFloat(item.cantidad) || 0) * (parseFloat(item.costo) || 0)).toFixed(2)}
                          </div>
                        </div>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-system-card transition-all ml-2"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Summary and Payment */}
          <div className="lg:w-80 flex flex-col gap-6 shrink-0">
            <div className="bg-white border border-slate-200 rounded-system-card p-6 shadow-sm space-y-6">
              <h4 className="text-slate-400 matte-label flex items-center gap-2">
                <Calculator size={14} className="text-brand" /> Detalles de pago
              </h4>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <span className="text-slate-500 matte-label block ml-1 mb-2">Método de pago</span>
                  <select
                    value={metodoPago}
                    onChange={(e) => setMetodoPago(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-system-card py-3 px-4 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-brand/10 transition-all appearance-none"
                  >
                    <option value="TRANSFERENCIA">Transferencia / Zelle</option>
                    <option value="EFECTIVO">Efectivo ($)</option>
                    <option value="PAGO MOVIL">Pago Móvil (Bs)</option>
                    <option value="CRÉDITO">Crédito / CxP</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-slate-500 matte-label block ml-1 mb-2">Referencia / no. factura</span>
                  <input
                    type="text"
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                    placeholder="Ref. 0000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-system-card py-3 px-4 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-brand/10 transition-all"
                  />
                </div>

                <div className="space-y-1.5 pt-4 border-t border-slate-100">
                  <div className="flex justify-between text-slate-400 matte-label">
                    <span>Subtotal</span>
                    <span>${totals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400 matte-label">
                    <span>IVA (16%)</span>
                    <span>${totals.iva.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-800 matte-label">Total orden</span>
                    <span className="text-2xl font-bold text-emerald-600">${totals.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 rounded-system-card p-6 text-white space-y-4">
              <div>
                <span className="text-white/40 matte-label block mb-2">Comentarios / notas</span>
                <textarea
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Instrucciones adicionales..."
                  className="w-full bg-white/5 border border-white/10 rounded-system-card p-3 text-xs focus:outline-none focus:border-emerald-500/50 resize-none h-24"
                />
              </div>
              <div className="flex items-center gap-3 text-xs text-white/60 bg-white/5 p-3 rounded-system-card border border-white/10">
                <AlertCircle size={14} className="text-brand shrink-0" />
                <p>La orden se registrará como <b>COMPLETADA</b> y actualizará el stock disponible.</p>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-8 py-6 border-t border-slate-200 bg-white flex gap-4 shrink-0">
          <Button variant="secondary" onClick={() => closeModal('orderForm')} className="flex-1 py-4">
            Cancelar
          </Button>
          <Button
            disabled={selectedItems.length === 0 || isSubmitting || !selectedSupplierId}
            onClick={handleSubmit}
            className={`flex-[2] py-4 shadow-xl ${selectedItems.length > 0 && selectedSupplierId ? 'shadow-emerald-500/20' : ''}`}
            icon={isSubmitting ? undefined : ArrowRight}
          >
            {isSubmitting ? 'Procesando...' : 'Confirmar y Generar Orden'}
          </Button>
        </div>
      </div>
    </div>
  );
};
