import React from 'react';
import {
  X, Users, MapPin, CreditCard, FileText,
  ChevronDown, ChevronUp, Phone, Mail,
  ShieldCheck, Globe, Hash, Info, Calendar as CalendarIcon, Edit3
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { useClientForm } from '../../hooks/useClientForm.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';

/**
 * Top-level Accordion component for the Client Form.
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
          <span className={`matte-label ${isExpanded ? 'text-slate-800' : 'text-slate-500'}`}>{label}</span>
        </div>
        {isExpanded ? <ChevronUp size={18} className="text-slate-300" /> : <ChevronDown size={18} className="text-slate-300" />}
      </button>
      <div className={`px-6 pb-6 pt-4 space-y-4 ${isExpanded ? 'block' : 'hidden'}`}>
        {children}
      </div>
    </div>
  );
});

export const ClientFormModal = () => {
  const clientModalState = useStore(state => state.modals.clientForm);
  const closeModal = useStore(state => state.closeModal);
  const createClient = useStore(state => state.createClient);
  const updateClient = useStore(state => state.updateClient);
  const addNotification = useStore(state => state.addNotification);
  const { isOpen, mode, client } = clientModalState;

  const {
    formData,
    expandedSection,
    handleChange,
    toggleSection
  } = useClientForm(client, isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
      onClick={() => closeModal('clientForm')}
    >
      <div
        className="bg-slate-50 rounded-system-card w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-98 duration-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-brand text-white p-3 rounded-system-card shadow-lg shadow-brand/20">
              <Users size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl">
                {mode === 'create' ? 'Nuevo Cliente' : 'Editar Cliente'}
              </h3>
              <p className="matte-label text-slate-400 mt-1">Directorio de Clientes</p>
            </div>
          </div>
          <button onClick={() => closeModal('clientForm')} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar gpu-scroll">
          <Accordion
            id="datos"
            label="Información del Cliente"
            icon={Users}
            isExpanded={expandedSection === 'datos'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                className="md:col-span-2"
                label="Nombre o Razón Social"
                placeholder="Ej. Distribuidora Los Andes CA"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                icon={Users}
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
                label="Teléfono"
                placeholder="+58 412 0000000"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                icon={Phone}
              />
              <Input
                className="md:col-span-2"
                label="Correo Electrónico"
                type="email"
                placeholder="cliente@ejemplo.com"
                name="email"
                value={formData.email}
                onChange={handleChange}
                icon={Mail}
              />
            </div>
          </Accordion>

          <Accordion
            id="ubicacion"
            label="Dirección y Ubicación"
            icon={MapPin}
            isExpanded={expandedSection === 'ubicacion'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                className="md:col-span-2"
                label="Dirección Física"
                placeholder="Calle, Edificio, Local..."
                name="direccion"
                value={formData.direccion}
                onChange={handleChange}
                icon={MapPin}
              />
              <Input
                label="Ciudad"
                placeholder="Caracas"
                name="ciudad"
                value={formData.ciudad}
                onChange={handleChange}
                icon={Globe}
              />
              <Input
                label="Código Postal"
                placeholder="1010"
                name="codigoPostal"
                value={formData.codigoPostal}
                onChange={handleChange}
                icon={Hash}
              />
            </div>
          </Accordion>

          <Accordion
            id="credito"
            label="Condiciones Comerciales"
            icon={CreditCard}
            isExpanded={expandedSection === 'credito'}
            onToggle={toggleSection}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Límite de Crédito ($)"
                type="number"
                name="limiteCredito"
                placeholder="0.00"
                value={formData.limiteCredito}
                onChange={handleChange}
                icon={CreditCard}
              />
              <Select
                label="Días de Crédito"
                name="diasCredito"
                value={formData.diasCredito}
                onChange={handleChange}
                icon={CalendarIcon}
                options={[
                  { label: 'Contado (0 días)', value: '0' },
                  { label: '7 días', value: '7' },
                  { label: '15 días', value: '15' },
                  { label: '30 días', value: '30' },
                  { label: '45 días', value: '45' },
                ]}
              />
              <div className="md:col-span-2 flex items-center justify-between p-4 bg-slate-50 rounded-system-card border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 text-emerald-600 rounded-system-card">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Estatus de Exención</p>
                    <p className="matte-label text-slate-500">¿Contribuyente exento de IVA?</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="exentoIva"
                    checked={formData.exentoIva}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
                </label>
              </div>
              <Input
                className="md:col-span-2"
                label="Porcentaje de Retención (%)"
                type="number"
                name="retencion"
                placeholder="0"
                value={formData.retencion}
                onChange={handleChange}
                icon={FileText}
              />
            </div>
          </Accordion>

          <Accordion
            id="notas"
            label="Notas y Observaciones"
            icon={Info}
            isExpanded={expandedSection === 'notas'}
            onToggle={toggleSection}
          >
            <textarea
              name="notas"
              value={formData.notas}
              onChange={handleChange}
              placeholder="Información adicional sobre el cliente..."
              className="w-full h-32 p-4 bg-white border border-slate-200 rounded-system-card text-sm font-medium text-slate-700 focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all outline-none resize-none"
            />
          </Accordion>
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-slate-200 flex gap-4 bg-white shrink-0">
          <Button variant="secondary" onClick={() => closeModal('clientForm')} className="flex-1">
            Cancelar
          </Button>
          <Button
            onClick={async () => {
              const res = mode === 'create'
                ? await createClient(formData)
                : await updateClient(client.id, formData);

              if (res.success) {
                closeModal('clientForm');
              } else {
                addNotification('Error', 'No se pudo guardar la información del cliente.', 'alert');
              }
            }}
            className="flex-[2] py-4"
            icon={mode === 'create' ? Users : Edit3}
          >
            {mode === 'create' ? 'Registrar Cliente' : 'Actualizar Información'}
          </Button>
        </div>
      </div>
    </div>
  );
};
