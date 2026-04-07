import React from 'react';
import {
  X, Truck, MapPin, Briefcase, FileText,
  ChevronDown, ChevronUp, Phone, Mail,
  ShieldCheck, Globe, Hash, Info, Edit3
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { useSupplierForm } from '../../hooks/useSupplierForm.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';

const Accordion = React.memo(({ id, label, icon: Icon, children, isExpanded, onToggle }) => {
  return (
    <div className={`border border-slate-200 rounded-system-card mb-4 bg-white shadow-sm transition-all hover:border-slate-300 relative ${isExpanded ? 'z-50 overflow-visible' : 'z-10 overflow-hidden'} focus-within:z-[100]`}>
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

export const SupplierFormModal = () => {
  const supplierModalState = useStore(state => state.modals.supplierForm);
  const closeModal = useStore(state => state.closeModal);
  const addNotification = useStore(state => state.addNotification);
  const createSupplier = useStore(state => state.createSupplier);
  const updateSupplier = useStore(state => state.updateSupplier);
  const { isOpen, mode, supplier } = supplierModalState;

  const {
    formData,
    expandedSection,
    handleChange,
    toggleSection
  } = useSupplierForm(supplier, isOpen);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    const res = mode === 'create'
      ? await createSupplier(formData)
      : await updateSupplier(supplier.id, formData);

    if (res.success) {
      closeModal('supplierForm');
    } else {
      addNotification('Error', 'No se pudo guardar la información del proveedor.', 'alert');
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
      onClick={() => closeModal('supplierForm')}
    >
      <div
        className="bg-slate-50 rounded-system-card w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-98 duration-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-brand text-white p-3 rounded-system-card shadow-lg shadow-brand/20">
              <Truck size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl">
                {mode === 'create' ? 'Nuevo proveedor' : 'Editar proveedor'}
              </h3>
              <p className="text-slate-400 matte-label">Directorio de proveedores</p>
            </div>
          </div>
          <button onClick={() => closeModal('supplierForm')} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar gpu-scroll">
          <Accordion
            id="datos"
            label="Información del Proveedor"
            icon={Briefcase}
            isExpanded={expandedSection === 'datos'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                className="md:col-span-2"
                label="Razón Social"
                placeholder="Ej. Distribuidora Polar CA"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                icon={Briefcase}
              />
              <Input
                label="RIF / Identificación Fiscal"
                placeholder="J-00000000-0"
                name="rif"
                value={formData.rif}
                onChange={handleChange}
                icon={Hash}
              />
              <Input
                label="Teléfono de Contacto"
                placeholder="+58 412 0000000"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                icon={Phone}
              />
              <Input
                className="md:col-span-2"
                label="Correo de Pedidos"
                type="email"
                placeholder="ventas@proveedor.com"
                name="email"
                value={formData.email}
                onChange={handleChange}
                icon={Mail}
              />
            </div>
          </Accordion>

          <Accordion
            id="ubicacion"
            label="Localización y Categoría"
            icon={MapPin}
            isExpanded={expandedSection === 'ubicacion'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                className="md:col-span-2"
                label="Dirección de Sede"
                placeholder="Calle, Edificio, Local..."
                name="direccion"
                value={formData.direccion}
                onChange={handleChange}
                icon={MapPin}
              />
              <Select
                label="Categoría de Suministro"
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                icon={Briefcase}
                options={[
                  { label: 'General', value: 'GENERAL' },
                  { label: 'Alimentos', value: 'ALIMENTOS' },
                  { label: 'Bebidas', value: 'BEBIDAS' },
                  { label: 'Limpieza', value: 'LIMPIEZA' },
                  { label: 'Electrónica', value: 'ELECTRONICA' },
                ]}
              />
              <Select
                label="Estatus"
                name="estado"
                value={formData.estado}
                onChange={handleChange}
                icon={ShieldCheck}
                options={[
                  { label: 'Activo', value: 'ACTIVO' },
                  { label: 'Inactivo', value: 'INACTIVO' },
                ]}
              />
            </div>
          </Accordion>

          <Accordion
            id="notas"
            label="Notas Internas"
            icon={Info}
            isExpanded={expandedSection === 'notas'}
            onToggle={toggleSection}
          >
            <textarea
              name="notas"
              value={formData.notas}
              onChange={handleChange}
              placeholder="Ej: Solo entregan los martes, requiere orden de compra previa..."
              className="w-full h-32 p-4 bg-white border border-slate-200 rounded-system-card text-sm font-medium text-slate-700 focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all outline-none resize-none"
            />
          </Accordion>
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-slate-200 flex gap-4 bg-white shrink-0">
          <Button variant="secondary" onClick={() => closeModal('supplierForm')} className="flex-1">
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-[2] py-4"
            icon={mode === 'create' ? Truck : Edit3}
          >
            {mode === 'create' ? 'Registrar Proveedor' : 'Actualizar Información'}
          </Button>
        </div>
      </div>
    </div>
  );
};
