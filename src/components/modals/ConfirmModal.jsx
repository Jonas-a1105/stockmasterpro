import React from 'react';
import { AlertTriangle, Trash2, Info, X } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { Button } from '../ui/Button.jsx';

export const ConfirmModal = () => {
  const { confirmModal, closeConfirmModal } = useStore();
  const { isOpen, title, message, onConfirm, type = 'danger' } = confirmModal;

  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <Trash2 className="text-red-600" size={28} />;
      case 'warning':
        return <AlertTriangle className="text-amber-600" size={28} />;
      case 'info':
        return <Info className="text-blue-600" size={28} />;
      default:
        return <AlertTriangle className="text-slate-600" size={28} />;
    }
  };

  const getIconBg = () => {
    switch (type) {
      case 'danger': return 'bg-red-50';
      case 'warning': return 'bg-amber-50';
      case 'info': return 'bg-blue-50';
      default: return 'bg-slate-50';
    }
  };

  const getConfirmButtonVariant = () => {
    switch (type) {
      case 'danger': return 'danger';
      case 'warning': return 'warning';
      case 'info': return 'primary';
      default: return 'primary';
    }
  };

  const handleConfirm = async () => {
    if (onConfirm) {
      await onConfirm();
    }
    closeConfirmModal();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-100">
      {/* Backdrop */}
      <div
        onClick={closeConfirmModal}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />

      {/* Modal Card */}
      <div
        className="relative bg-white rounded-system-card w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-98 duration-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-8">
          <div className="flex items-start gap-5">
            <div className={`shrink-0 w-14 h-14 rounded-system-card ${getIconBg()} flex items-center justify-center shadow-inner`}>
              {getIcon()}
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
              <p className="text-slate-500 leading-relaxed text-sm">
                {message}
              </p>
            </div>

            <button
              onClick={closeConfirmModal}
              className="shrink-0 p-1 rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mt-10 flex gap-3">
            <Button
              variant="secondary"
              onClick={closeConfirmModal}
              className="flex-1 py-3 text-sm font-bold h-auto"
            >
              Cancelar
            </Button>
            <Button
              variant={getConfirmButtonVariant()}
              onClick={handleConfirm}
              className="flex-[1.5] py-3 text-sm font-bold h-auto"
            >
              Confirmar Acción
            </Button>
          </div>
        </div>

        {/* Subtle bottom indicator for danger type */}
        {type === 'danger' && (
          <div className="h-1 bg-red-500/10 w-full" />
        )}
      </div>
    </div>
  );
};
