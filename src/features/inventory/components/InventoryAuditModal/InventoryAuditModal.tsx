import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Search, Package, CheckCircle2, Loader2, History 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { 
  useStartAuditMutation, 
  useActiveAuditQuery, 
  useAddItemToAuditMutation, 
  useFinishAuditMutation 
} from '../../services/useInventoryAudit';
import { useStore } from '@/store/useStore';
import { fetchProductBySku } from '../../services/useProducts';
import { Modal } from '@/components/shared/Modal/Modal';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './InventoryAuditModal.module.css';

interface InventoryAuditItem {
  id: number;
  auditId: number;
  productId: number;
  stockEsperado: number;
  stockFisico: number;
  discrepancia: number;
  product: {
    id: number;
    nombre: string;
    sku: string;
  };
}

interface ActiveAudit {
  id: number;
  usuario: string;
  items: InventoryAuditItem[];
}

interface InventoryAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InventoryAuditModal = ({ isOpen, onClose }: InventoryAuditModalProps) => {
  const { t } = useTranslation();
  const user = useStore(state => state.user);
  
  const { data: activeAudit, isLoading: isLoadingActive } = useActiveAuditQuery() as { data: ActiveAudit | undefined; isLoading: boolean };
  const startAuditMutation = useStartAuditMutation();
  const addItemMutation = useAddItemToAuditMutation();
  const finishAuditMutation = useFinishAuditMutation();

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && !activeAudit && !isLoadingActive) {
      startAuditMutation.mutate({ usuario: user?.nombre || 'Admin' });
    }
  }, [isOpen, activeAudit, isLoadingActive, user, startAuditMutation]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    try {
      const product = await fetchProductBySku(searchTerm);
      if (product && activeAudit) {
        addItemMutation.mutate({
          auditId: activeAudit.id,
          productId: product.id,
          stockFisico: product.stock
        });
        setSearchTerm('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUpdateStock = useCallback((productId: number, stockFisico: string) => {
    if (!activeAudit) return;
    addItemMutation.mutate({
      auditId: activeAudit.id,
      productId,
      stockFisico: parseInt(stockFisico) || 0
    });
  }, [activeAudit, addItemMutation]);

  const handleFinish = useCallback(() => {
    if (!activeAudit) return;
    if (window.confirm(t('inventory.audit.confirm_finish', '¿Está seguro de finalizar la auditoría? Esto ajustará el stock real de los productos modificados.'))) {
      finishAuditMutation.mutate(activeAudit.id, {
        onSuccess: () => onClose()
      });
    }
  }, [activeAudit, finishAuditMutation, onClose, t]);

  const handleClose = useCallback(() => {
    setSearchTerm('');
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  const auditItems = activeAudit?.items || [];
  const isAddDisabled = isSearching || !searchTerm.trim() || !activeAudit;
  const isFinishDisabled = finishAuditMutation.isPending || !auditItems.length;

  return (
    <Portal>
      <Modal 
        isOpen={isOpen} 
        onClose={handleClose} 
        maxWidth="max-w-3xl"
        className={styles.modalStandard}
      >
        <Modal.Header 
          title={t('inventory.audit.title', 'Auditoría de Inventario')}
          subtitle={`Sesión #${activeAudit?.id || '...'} - ${activeAudit?.usuario || 'Cargando...'}`}
          icon={History}
          onClose={handleClose}
        />

        <Modal.Body className={styles.content}>
          <form className={styles.searchSection} onSubmit={handleSearch}>
            <div className={styles.searchBar}>
              <Search className={styles.searchIcon} size={18} />
              <input
                ref={searchInputRef}
                className={styles.searchInput}
                type="text"
                placeholder={t('inventory.audit.search_placeholder', 'Escanear SKU o buscar producto...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
            </div>
            <button 
              type="submit" 
              className={styles.btnApply} 
              disabled={isAddDisabled}
            >
              {isSearching ? <Loader2 className="animate-spin" size={18} /> : t('common.add', 'Agregar')}
            </button>
          </form>

          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>{t('common.product', 'Producto')}</th>
                  <th className={styles.th}>{t('inventory.audit.expected', 'Esperado')}</th>
                  <th className={styles.th}>{t('inventory.audit.physical', 'Físico')}</th>
                  <th className={styles.th}>{t('inventory.audit.diff', 'Diferencia')}</th>
                </tr>
              </thead>
              <tbody>
                {auditItems.map(item => (
                  <tr key={item.id}>
                    <td className={styles.td}>
                      <div className={styles.productName}>{item.product.nombre}</div>
                      <div className={styles.sku}>{item.product.sku}</div>
                    </td>
                    <td className={styles.td}>{item.stockEsperado}</td>
                    <td className={styles.td}>
                      <input
                        type="number"
                        className={styles.stockInput}
                        value={item.stockFisico}
                        onChange={(e) => handleUpdateStock(item.productId, e.target.value)}
                      />
                    </td>
                    <td className={styles.td}>
                      <span className={
                        item.discrepancia > 0 ? styles.diffPositive : 
                        item.discrepancia < 0 ? styles.diffNegative : 
                        styles.diffNeutral
                      }>
                        {item.discrepancia > 0 ? `+${item.discrepancia}` : item.discrepancia}
                      </span>
                    </td>
                  </tr>
                ))}
                {(auditItems.length === 0) && (
                  <tr>
                    <td colSpan={4} className={styles.td} style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
                      <Package size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                      <p>{t('inventory.audit.empty_msg', 'Escanee productos para iniciar el conteo')}</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <button className={styles.btnCancel} onClick={handleClose}>{t('common.close', 'Cerrar')}</button>
          <button 
            className={styles.btnSuccess} 
            onClick={handleFinish}
            disabled={isFinishDisabled}
          >
            {finishAuditMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
            {t('inventory.audit.apply_btn', 'Finalizar y Ajustar Stock')}
          </button>
        </Modal.Footer>
      </Modal>
    </Portal>
  );
};

export default InventoryAuditModal;
