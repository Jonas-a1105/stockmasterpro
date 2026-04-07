import React from 'react';
import {
  X, Package, Tags, DollarSign, Truck,
  ChevronDown, ChevronUp, Barcode, Layers, MapPin,
  AlertTriangle, Calendar as CalendarIcon, Phone, ShieldCheck
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { useProductForm } from '../../hooks/useProductForm.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';

/**
 * Top-level Accordion component to prevent re-mounts and focus loss.
 */
const Accordion = React.memo(({ id, label, icon: Icon, children, isExpanded, onToggle }) => {
  return (
    <div className={`border border-slate-200 rounded-system-card mb-4 bg-white shadow-sm transition-all hover:border-slate-300 relative ${isExpanded ? 'z-20 overflow-visible' : 'z-0 overflow-hidden'}`}>
      <button
        type="button"
        onClick={() => onToggle(id)}
        className={`w-full py-4 px-6 flex items-center justify-between hover:bg-slate-50 transition-colors ${isExpanded ? 'border-b border-slate-100 bg-slate-50/50' : ''}`}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-system-card ${isExpanded ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-400'}`}>
            <Icon size={18} />
          </div>
          <span className={`font-bold text-sm ${isExpanded ? 'text-slate-800' : 'text-slate-500'}`}>{label}</span>
        </div>
        {isExpanded ? <ChevronUp size={18} className="text-slate-300" /> : <ChevronDown size={18} className="text-slate-300" />}
      </button>
      <div className={`px-6 pb-6 pt-4 space-y-4 ${isExpanded ? 'block' : 'hidden'}`}>
        {children}
      </div>
    </div>
  );
});

export const ProductFormModal = () => {
  const formModalState = useStore(state => state.modals.form);
  const closeModal = useStore(state => state.closeModal);
  const { isOpen, mode, product } = formModalState;
  const createProduct = useStore(state => state.createProduct);
  const updateProduct = useStore(state => state.updateProduct);

  const {
    formData,
    expandedSection,
    handleChange,
    toggleSection,
    calculations
  } = useProductForm(product, isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
      onClick={() => closeModal('form')}
    >
      <div
        className="bg-slate-50 rounded-system-card w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-98 duration-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-brand text-white p-3 rounded-system-card shadow-lg shadow-brand/20">
              <Package size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl">
                {mode === 'create' ? 'Nuevo producto' : 'Editar producto'}
              </h3>
              <p className="text-slate-400 matte-label">Módulo de inventario</p>
            </div>
          </div>
          <button onClick={() => closeModal('form')} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar gpu-scroll">
          <Accordion
            id="principal"
            label="Información Principal"
            icon={Package}
            isExpanded={expandedSection === 'principal'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                className="md:col-span-2"
                label="Nombre del Producto"
                placeholder="Ej. Aceite Vegetal 1L"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                icon={Package}
              />
              <Input
                label="Código / SKU"
                placeholder="SKU-0000"
                name="codigo"
                value={formData.codigo}
                onChange={handleChange}
                icon={Barcode}
              />
              <Input
                label="Categoría"
                placeholder="Seleccionar..."
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                icon={Layers}
              />
            </div>
          </Accordion>

          <Accordion
            id="precios"
            label="Precios y Rentabilidad"
            icon={DollarSign}
            isExpanded={expandedSection === 'precios'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Costo Unitario ($)"
                type="number"
                name="costoUnitario"
                value={formData.costoUnitario}
                onChange={handleChange}
                icon={DollarSign}
              />
              <Input
                label="Margen de Ganancia (%)"
                type="number"
                name="porcentaje"
                value={formData.porcentaje}
                onChange={handleChange}
                icon={Tags}
              />
              <Select
                label="Estatus Fiscal / IVA"
                name="iva"
                value={formData.iva}
                onChange={handleChange}
                icon={ShieldCheck}
                options={[
                  { label: 'Exento (0%)', value: '0' },
                  { label: 'General (16%)', value: '16' },
                  { label: 'Reducido (8%)', value: '8' },
                ]}
                className="md:col-span-2"
              />
              <div className="md:col-span-2 p-5 bg-brand/5 rounded-system-card border border-brand/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="matte-label text-brand block mb-1">Precio de venta sugerido</span>
                    <div className="text-3xl font-bold text-slate-800 flex items-baseline gap-1">
                      <span className="text-lg font-bold text-brand">$</span>
                      {formData.precioVenta || '0.00'}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="matte-label text-slate-400 block mb-1">Ganancia neta</span>
                    <div className="text-xl font-bold text-emerald-600">
                      +${(parseFloat(formData.precioVenta) - (parseFloat(calculations.montoIva) + parseFloat(formData.costoUnitario) || 0)).toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-brand/10 grid grid-cols-2 gap-4">
                  <div>
                    <span className="matte-label text-slate-400 block">Base imponible</span>
                    <span className="text-sm font-bold text-slate-600">${calculations.baseImponible}</span>
                  </div>
                  <div className="text-right">
                    <span className="matte-label text-slate-400 block">Monto IVA ({formData.iva}%)</span>
                    <span className="text-sm font-bold text-slate-600">${calculations.montoIva}</span>
                  </div>
                </div>
              </div>
            </div>
          </Accordion>

          <Accordion
            id="inventario"
            label="Stock y Logística"
            icon={Truck}
            isExpanded={expandedSection === 'inventario'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Stock Inicial"
                type="number"
                name="cantidad"
                placeholder="0"
                value={formData.cantidad}
                onChange={handleChange}
                icon={Package}
              />
              <Select
                label="Unidad de Medida"
                name="unidad"
                value={formData.unidad}
                onChange={handleChange}
                icon={Layers}
                options={[
                  { label: 'Unidad (und)', value: 'und' },
                  { label: 'Caja (cja)', value: 'cja' },
                  { label: 'Bulto (blt)', value: 'blt' },
                  { label: 'Kilogramos (kg)', value: 'kg' },
                  { label: 'Gramos (gr)', value: 'gr' },
                  { label: 'Litros (L)', value: 'l' },
                  { label: 'Mililitros (ml)', value: 'ml' },
                ]}
              />

              <Input
                label="Stock Mínimo (Alerta)"
                type="number"
                name="stockMin"
                placeholder="10"
                value={formData.stockMin}
                onChange={handleChange}
                icon={AlertTriangle}
              />
              <Input
                label="Ubicación"
                placeholder="Pasillo A, Estante 1"
                name="ubicacion"
                value={formData.ubicacion}
                onChange={handleChange}
                icon={MapPin}
              />
              <Input
                label="Fecha de Vencimiento"
                type="date"
                name="vencimiento"
                value={formData.vencimiento}
                onChange={handleChange}
                icon={CalendarIcon}
              />
              <Input
                label="Conversión / Presentación"
                placeholder="Ej. 1 Caja = 12 L"
                name="presentacion"
                value={formData.presentacion}
                onChange={handleChange}
                icon={Layers}
              />
            </div>
          </Accordion>

          <Accordion
            id="proveedor"
            label="Información del Proveedor"
            icon={Truck}
            isExpanded={expandedSection === 'proveedor'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Empresa Proveedora"
                placeholder="Ej. Distribuidora Alimentos CA"
                name="proveedor"
                value={formData.proveedor}
                onChange={handleChange}
                icon={Truck}
              />
              <Input
                label="Contacto del Proveedor"
                placeholder="Teléfono / WhatsApp"
                name="contactoProveedor"
                value={formData.contactoProveedor}
                onChange={handleChange}
                icon={Phone}
              />
            </div>
          </Accordion>
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-slate-200 flex gap-4 bg-white shrink-0">
          <Button variant="secondary" onClick={() => closeModal('form')} className="flex-1">
            Cancelar
          </Button>
          <Button
            onClick={async () => {
              const action = mode === 'create' ? createProduct(formData) : updateProduct(product.id, formData);
              const result = await action;
              if (result.success) closeModal('form');
            }}
            className="flex-[2] py-4"
            icon={mode === 'create' ? Package : Tags}
          >
            {mode === 'create' ? 'Registrar Producto' : 'Actualizar Información'}
          </Button>
        </div>
      </div>
    </div>
  );
};
