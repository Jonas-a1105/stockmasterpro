import React, { useState } from 'react';
import { MinusCircle, X, FileText } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';

import { Select } from '../ui/Select.jsx';

export const AjusteModal = () => {
  const adjustmentModalState = useStore(state => state.modals.ajuste);
  const closeModal = useStore(state => state.closeModal);
  const adjustStock = useStore(state => state.adjustStock);
  const addNotification = useStore(state => state.addNotification);
  const { isOpen, product } = adjustmentModalState;

  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tipo, setTipo] = useState('merma');

  if (!isOpen || !product) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-100" onClick={() => closeModal('ajuste')}>
      <div className="bg-white rounded-system-card w-full max-w-md shadow-2xl overflow-visible relative animate-in zoom-in-98 duration-100" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-3xl">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <MinusCircle size={18} className="text-amber-500" /> Ajuste de Stock / Merma
          </h3>
          <button onClick={() => closeModal('ajuste')} className="p-1 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6 p-3 bg-slate-50 rounded-system-card border border-slate-100">
            <img src={product.img} className="w-10 h-10 rounded-system-card object-cover" alt="" />
            <div>
              <p className="text-sm font-semibold text-slate-800">{product.nombre}</p>
              <p className="matte-label text-slate-500">Stock actual: {product.stock} {product.unit || product.unidad}</p>
            </div>
          </div>

          <form className="space-y-4">
            <Select
              label="Tipo de Movimiento"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              options={[
                { label: 'Salida por Merma / Daño', value: 'merma' },
                { label: 'Consumo Interno', value: 'consumo' },
                { label: 'Corrección (Restar)', value: 'correccion_resta' },
                { label: 'Corrección (Sumar)', value: 'correccion_suma' },
              ]}
              name="tipo"
            />

            <Input
              label={`Cantidad a Ajustar (${product.unidad})`}
              type="number"
              placeholder="Ej: 2"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />

            <div>
              <label className="matte-label text-slate-500 ml-1 mb-1.5 block">Motivo u Observación</label>
              <textarea
                rows="2"
                placeholder="Ej: Producto roto en el pasillo..."
                className="w-full bg-slate-50 border border-slate-200 rounded-system-card p-3 text-sm outline-none focus:ring-2 focus:ring-brand/20 focus:bg-white focus:border-brand"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              ></textarea>
            </div>
          </form>
        </div>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 rounded-b-3xl">
          <Button variant="secondary" onClick={() => closeModal('ajuste')}>
            Cancelar
          </Button>
          <Button
            onClick={async () => {
              if (!cantidad || isNaN(cantidad)) {
                addNotification('Error de Validación', 'Ingrese una cantidad válida', 'error');
                return;
              }
              const res = await adjustStock({
                id: product.id,
                cantidad: parseFloat(cantidad),
                motivo: motivo || 'Ajuste manual',
                tipo: tipo.toUpperCase()
              });
              if (res.success) {
                closeModal('ajuste');
              } else {
                addNotification('Error de Ajuste', res.error, 'error');
              }
            }}
            className="px-6"
          >
            Guardar Ajuste
          </Button>
        </div>
      </div>
    </div>
  );
};
