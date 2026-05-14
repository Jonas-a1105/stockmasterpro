import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBranchesQuery, useBranchTransfersQuery, useCreateTransferMutation } from '../../services/useBranches';
import { Store, ArrowRight, CheckCircle, Clock, XCircle, Plus } from 'lucide-react';
import { LoadingOverlay } from '@/components/shared';
import clsx from 'clsx';
import styles from './TransfersDashboard.module.css';
import { useStore } from '@/store/useStore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useProductsQuery } from '@/features/inventory/services/useProducts';
import { useNotify } from '@/hooks/useNotify';

export const TransfersDashboard = () => {
  const { t } = useTranslation();
  const notify = useNotify();
  const { data: branchesData, isLoading: branchesLoading } = useBranchesQuery();
  const branches = branchesData?.data || [];
  
  const { data: transfersData, isLoading: transfersLoading } = useBranchTransfersQuery();
  const transfers = transfersData?.data || (Array.isArray(transfersData) ? transfersData : []);

  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className={clsx(styles.page, styles.animateIn)}>
      <LoadingOverlay isLoading={branchesLoading || transfersLoading} />
      
      <div className={styles.mainContent}>
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">Traslados de Mercancía</h1>
        </div>

        <div className={styles.headerActions}>
          <button className={styles.actionBtn} onClick={() => setIsModalOpen(true)}>
            <Plus size={20} />
            Nuevo Traslado
          </button>
        </div>

        <div className={styles.transfersList}>
          {transfers.length === 0 ? (
            <div className={styles.emptyState}>
              <ArrowRight size={48} className={styles.emptyIcon} />
              <p>No hay traslados registrados</p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha</th>
                  <th>Origen</th>
                  <th>Destino</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((t: any) => (
                  <tr key={t.id}>
                    <td>#{t.id}</td>
                    <td>{format(new Date(t.createdAt), "dd MMM yyyy, HH:mm", { locale: es })}</td>
                    <td>{t.sourceBranch?.name || t.sourceBranchId}</td>
                    <td>{t.destBranch?.name || t.destBranchId}</td>
                    <td>{t.product?.nombre || t.productId}</td>
                    <td>{t.quantity}</td>
                    <td>
                      <span className={clsx(styles.statusBadge, styles[`status${t.status}`])}>
                        {t.status === 'COMPLETADO' ? <CheckCircle size={14} /> : 
                         t.status === 'RECHAZADO' ? <XCircle size={14} /> : <Clock size={14} />}
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {isModalOpen && (
        <TransferModal 
          onClose={() => setIsModalOpen(false)} 
          branches={branches}
        />
      )}
    </div>
  );
};

const TransferModal = ({ onClose, branches }: { onClose: () => void, branches: any[] }) => {
  const [sourceId, setSourceId] = useState('');
  const [destId, setDestId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reference, setReference] = useState('');
  
  const { data: productsData } = useProductsQuery({ limit: 100 });
  const products = productsData?.data || [];
  
  const createMutation = useCreateTransferMutation();
  const notify = useNotify();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceId || !destId || !productId || quantity <= 0) {
      notify.error('Por favor complete todos los campos requeridos');
      return;
    }
    
    if (sourceId === destId) {
      notify.error('La sucursal de origen y destino no pueden ser la misma');
      return;
    }

    try {
      await createMutation.mutateAsync({
        sourceBranchId: Number(sourceId),
        destBranchId: Number(destId),
        productId: Number(productId),
        quantity: Number(quantity),
        reference: reference
      });
      notify.success('Traslado creado exitosamente');
      onClose();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Error al crear traslado');
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <h2>Nuevo Traslado</h2>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label>Sucursal Origen</label>
            <select value={sourceId} onChange={e => setSourceId(e.target.value)} required>
              <option value="">Seleccione origen...</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.formGroup}>
            <label>Sucursal Destino</label>
            <select value={destId} onChange={e => setDestId(e.target.value)} required>
              <option value="">Seleccione destino...</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.formGroup}>
            <label>Producto</label>
            <select value={productId} onChange={e => setProductId(e.target.value)} required>
              <option value="">Seleccione producto...</option>
              {products.map((p: any) => (
                <option key={p.id} value={p.id}>{p.nombre} (Stock global: {p.stock})</option>
              ))}
            </select>
          </div>
          <div className={styles.formGroup}>
            <label>Cantidad</label>
            <input type="number" min="1" value={quantity} onChange={e => setQuantity(Number(e.target.value))} required />
          </div>
          <div className={styles.formGroup}>
            <label>Referencia / Notas</label>
            <input type="text" value={reference} onChange={e => setReference(e.target.value)} />
          </div>
          
          <div className={styles.modalActions}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>Cancelar</button>
            <button type="submit" className={styles.submitBtn} disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creando...' : 'Crear Traslado'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
