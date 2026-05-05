import React, { useLayoutEffect, useState, useRef } from 'react';
import { 
  Search, MinusCircle, Printer, Edit3, Trash2, 
  CreditCard, FileText
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { useNavigate } from 'react-router-dom';
import { Portal } from '@/components/layouts/Sidebar/Portal.jsx';
import { useTranslation } from 'react-i18next';
import { useDeleteProductMutation } from '@/features/inventory/services/useProducts.js';
import { useDeleteClientMutation, useDeleteSupplierMutation } from '@/features/clients/services/useContacts.js';
import styles from './ActionMenu.module.css';

export const ActionMenu = React.memo(({ data, type = 'product', triggerRect }) => {
  const product = type === 'product' ? data : null;
  const client = type === 'client' ? data : null;
  const supplier = type === 'supplier' ? data : null;

  const { openModal, openConfirmModal, addNotification, setOpenMenuId } = useStore();
  const deleteProductMutation = useDeleteProductMutation();
  const deleteClientMutation = useDeleteClientMutation();
  const deleteSupplierMutation = useDeleteSupplierMutation();

  const navigate = useNavigate();
  const { t } = useTranslation();

  const menuRef = useRef(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (triggerRect && menuRef.current) {
      const menuWidth = 256; // w-64 = 16rem = 256px
      
      // Calculate position
      let top = triggerRect.bottom + window.scrollY + 8;
      let left = triggerRect.right - menuWidth + window.scrollX;

      // Adjust if it goes off screen (right)
      if (left + menuWidth > window.innerWidth) {
        left = window.innerWidth - menuWidth - 16;
      }
      
      // Adjust if it goes off screen (bottom)
      if (top + 300 > window.innerHeight + window.scrollY) {
        top = triggerRect.top + window.scrollY - 300 - 8;
      }

      setPosition({ top, left });
    }
  }, [triggerRect]);

  const productItems = [
    { 
      label: t('inventory.actions.view_details'), 
      icon: Search, 
      onClick: () => navigate(`/inventory/${product.id}`),
      className: styles.itemView
    },
    { 
      label: t('inventory.actions.adjust_stock'), 
      icon: MinusCircle, 
      onClick: () => openModal('ajuste', product),
      className: styles.itemAdjust
    },
    { 
      label: t('inventory.actions.print_label'), 
      icon: Printer, 
      onClick: () => openModal('etiqueta', product),
      className: styles.itemPrint
    },
    { 
      label: t('inventory.actions.edit_product'), 
      icon: Edit3, 
      onClick: () => openModal('form', product, 'edit'),
      className: styles.itemEdit
    },
    { 
      label: t('inventory.actions.delete'), 
      icon: Trash2, 
      onClick: () => openConfirmModal({
        title: t('inventory.actions.delete_confirm_title'),
        message: t('inventory.actions.delete_confirm_msg', { name: product?.nombre }),
        type: 'danger',
        onConfirm: async () => {
          try {
            await deleteProductMutation.mutateAsync(product.id);
            addNotification(t('inventory.actions.delete_success'), t('inventory.actions.delete_success_desc'), 'success');
          } catch (err) {
            addNotification(t('inventory.actions.delete_error'), err.message, 'error');
          }
        }
      }),
      className: styles.itemDelete
    }
  ];

  const clientItems = [
    { 
      label: t('clients.actions.view_profile'), 
      icon: Search, 
      onClick: () => navigate(`/clients/${client.id}`),
      className: styles.itemView
    },
    { 
      label: t('clients.actions.account_statement'), 
      icon: FileText, 
      onClick: () => openModal('clientStatement', client),
      className: styles.itemEdit
    },
    { 
      label: t('clients.actions.register_payment'), 
      icon: CreditCard, 
      onClick: () => openModal('clientPayment', client),
      className: styles.itemSuccess
    },
    { 
      label: t('clients.actions.edit_client'), 
      icon: Edit3, 
      onClick: () => openModal('clientForm', client, 'edit'),
      className: styles.itemPrint
    },
    { 
      label: t('clients.actions.delete'), 
      icon: Trash2, 
      onClick: () => openConfirmModal({
        title: t('clients.actions.delete_confirm_title'),
        message: t('clients.actions.delete_confirm_msg', { name: client?.nombre }),
        type: 'danger',
        onConfirm: async () => {
          try {
            await deleteClientMutation.mutateAsync(client.id);
            addNotification(t('clients.actions.delete_success'), t('clients.actions.delete_success_desc'), 'success');
          } catch (err) {
            addNotification(t('clients.actions.delete_error'), err.message, 'error');
          }
        }
      }),
      className: styles.itemDelete
    }
  ];

  const supplierItems = [
    { label: t('suppliers.actions.view_profile'), icon: Search, onClick: () => navigate(`/suppliers/${supplier.id}`), className: styles.itemView },
    { label: t('suppliers.actions.edit_supplier'), icon: Edit3, onClick: () => openModal('supplierForm', supplier, 'edit'), className: styles.itemPrint },
    { 
      label: t('suppliers.actions.delete'), 
      icon: Trash2, 
      onClick: () => openConfirmModal({
        title: t('suppliers.actions.delete_confirm_title'),
        message: t('suppliers.actions.delete_confirm_msg', { name: supplier?.nombre }),
        type: 'danger',
        onConfirm: async () => {
          try {
            await deleteSupplierMutation.mutateAsync(supplier.id);
            addNotification(t('suppliers.actions.delete_success'), t('suppliers.actions.delete_success_desc'), 'success');
          } catch (err) {
            addNotification(t('suppliers.actions.delete_error'), err.message, 'error');
          }
        }
      }),
      className: styles.itemDelete
    }
  ];

  const menuItems = type === 'product' ? productItems : type === 'client' ? clientItems : supplierItems;

  return (
    <Portal>
      {/* Invisible backdrop to close menu */}
      <div 
        className={styles.backdrop} 
        onClick={() => setOpenMenuId(null)}
      />
      
      <div 
        ref={menuRef}
        style={{ '--top': `${position.top}px`, '--left': `${position.left}px` }}
        className={styles.menu}
        onClick={(e) => e.stopPropagation()}
      >
        {menuItems.map((item, index) => (
          <button
            key={index}
            onClick={(e) => {
              e.stopPropagation();
              item.onClick();
              setOpenMenuId(null);
            }}
            className={`${styles.item} ${item.className}`}
          >
            <div className={styles.itemIconWrap}>
              <item.icon size={16} />
            </div>
            <span className={styles.itemLabel}>{item.label}</span>
          </button>
        ))}
      </div>
    </Portal>
  );
});

