import React from 'react';
import { 
  Search, MinusCircle, Printer, Edit3, Trash2, 
  CreditCard, UserCheck, FileText
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';

/**
 * Detached Action Menu component for Inventory and Client Cards.
 */
export const ActionMenu = React.memo(({ product, client, supplier, type = 'product' }) => {
  const { 
    setSelectedProduct, setSelectedClient, setSelectedSupplier, 
    openModal, openConfirmModal, deleteProduct, deleteClient, deleteSupplier,
    addNotification
  } = useStore();

  const productItems = [
    { 
      label: 'Ver detalles', 
      icon: Search, 
      onClick: () => setSelectedProduct(product),
      className: 'text-slate-600 hover:text-brand hover:bg-brand/5'
    },
    { 
      label: 'Ajustar Merma', 
      icon: MinusCircle, 
      onClick: () => openModal('ajuste', product),
      className: 'text-slate-600 hover:text-orange-600 hover:bg-orange-50'
    },
    { 
      label: 'Imprimir Etiqueta', 
      icon: Printer, 
      onClick: () => openModal('etiqueta', product),
      className: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
    },
    { 
      label: 'Editar Producto', 
      icon: Edit3, 
      onClick: () => openModal('form', product, 'edit'),
      className: 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
    },
    { 
      label: 'Eliminar', 
      icon: Trash2, 
      onClick: () => openConfirmModal({
        title: 'Eliminar Producto',
        message: `¿Estás seguro de que deseas eliminar "${product?.nombre}"? Esta acción no se puede deshacer.`,
        type: 'danger',
        onConfirm: () => deleteProduct(product.id)
      }),
      className: 'text-slate-600 hover:text-red-600 hover:bg-red-50 border-t border-slate-50 mt-1'
    }
  ];

  const clientItems = [
    { 
      label: 'Ver Ficha', 
      icon: Search, 
      onClick: () => setSelectedClient(client),
      className: 'text-slate-600 hover:text-brand hover:bg-brand/5'
    },
    { 
      label: 'Estado de Cuenta', 
      icon: FileText, 
      onClick: () => openModal('clientStatement', client),
      className: 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
    },
    { 
      label: 'Registrar Pago', 
      icon: CreditCard, 
      onClick: () => openModal('clientPayment', client),
      className: 'text-slate-600 hover:text-emerald-600 hover:bg-emerald-50'
    },
    { 
      label: 'Editar Cliente', 
      icon: Edit3, 
      onClick: () => openModal('clientForm', client, 'edit'),
      className: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-t border-slate-50 mt-1'
    },
    { 
      label: 'Eliminar', 
      icon: Trash2, 
      onClick: () => openConfirmModal({
        title: 'Eliminar Cliente',
        message: `¿Estás seguro de que deseas eliminar a "${client?.nombre}"? Se borrarán sus datos permanentemente.`,
        type: 'danger',
        onConfirm: () => deleteClient(client.id)
      }),
      className: 'text-slate-600 hover:text-red-600 hover:bg-red-50 border-t border-slate-50 mt-1'
    }
  ];

  const supplierItems = [
    { 
      label: 'Ver Ficha', 
      icon: Search, 
      onClick: () => setSelectedSupplier(supplier),
      className: 'text-slate-600 hover:text-brand hover:bg-brand/5'
    },
    { 
      label: 'Historial de Compras', 
      icon: FileText, 
      onClick: () => addNotification('Próximamente', 'El historial de compras estará disponible en una futura actualización.', 'info'),
      className: 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
    },
    { 
      label: 'Editar Proveedor', 
      icon: Edit3, 
      onClick: () => openModal('supplierForm', supplier, 'edit'),
      className: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-t border-slate-50 mt-1'
    },
    { 
      label: 'Eliminar', 
      icon: Trash2, 
      onClick: () => openConfirmModal({
        title: 'Eliminar Proveedor',
        message: `¿Estás seguro de que deseas eliminar a "${supplier?.nombre}"? Esta acción es irreversible.`,
        type: 'danger',
        onConfirm: () => deleteSupplier(supplier.id)
      }),
      className: 'text-slate-600 hover:text-red-600 hover:bg-red-50 border-t border-slate-50 mt-1'
    }
  ];

  const menuItems = type === 'product' ? productItems : type === 'client' ? clientItems : supplierItems;

  return (
    <div className="absolute right-0 sm:right-12 top-0 mt-2 w-64 bg-white rounded-system-card shadow-xl border border-slate-100 z-30 py-2 overflow-hidden animate-in zoom-in-95 duration-100 origin-top-right text-left">
      {menuItems.map((item, index) => (
        <button
          key={index}
          onClick={(e) => {
            e.stopPropagation();
            item.onClick();
          }}
          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-all duration-200 group ${item.className}`}
        >
          <div className="transition-transform duration-200 group-hover:scale-110 flex-shrink-0">
            <item.icon size={16} />
          </div>
          <span className="font-medium whitespace-nowrap">{item.label}</span>
        </button>
      ))}
    </div>
  );
});
