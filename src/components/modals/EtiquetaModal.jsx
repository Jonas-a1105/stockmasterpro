import { Printer, X, Barcode } from 'lucide-react';
import { useStore } from '../../store/useStore.js';

export const EtiquetaModal = () => {
  const { modals, closeModal, addNotification } = useStore();
  const { isOpen, product: prod } = modals.etiqueta;

  if (!isOpen || !prod) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-100" onClick={() => closeModal('etiqueta')}>
      <div className="bg-white rounded-system-card w-full max-w-sm shadow-2xl overflow-hidden flex flex-col items-center p-8 animate-in zoom-in-98 duration-100" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 w-full justify-center pb-4 border-b border-slate-100">
          <Printer size={18} className="text-brand" /> Vista Previa de Etiqueta
        </h3>

        <div className="bg-white border-2 border-dashed border-slate-300 rounded-system-card w-full p-6 flex flex-col items-center gap-2 shadow-sm">
          <span className="matte-label text-slate-500">{prod.categoria}</span>
          <h4 className="text-lg font-bold text-slate-900 text-center leading-tight">{prod.nombre}</h4>
          <div className="my-3 text-slate-800">
            <Barcode size={64} strokeWidth={1} />
          </div>
          <span className="matte-label text-slate-500">{prod.sku}</span>
          <div className="mt-4 text-center w-full pt-4 border-t border-slate-100">
            <div className="text-3xl font-bold text-slate-900">{prod.precio}</div>
            <div className="text-sm font-bold text-slate-400 mt-1">{prod.precioVES}</div>
          </div>
        </div>

        <div className="mt-8 w-full flex gap-3">
          <button onClick={() => closeModal('etiqueta')} className="flex-1 px-4 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-system-card transition-colors">Cerrar</button>
          <button onClick={() => {
            addNotification('Impresión', 'Enviando a la cola de impresión...', 'success');
            closeModal('etiqueta');
          }} className="flex-1 px-4 py-3 text-sm font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-system-card transition-colors shadow-md">Imprimir</button>
        </div>
      </div>
    </div>
  );
};
