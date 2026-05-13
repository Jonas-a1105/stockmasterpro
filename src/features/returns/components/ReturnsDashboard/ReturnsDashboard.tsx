import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Plus, Search, CheckCircle, AlertTriangle, Package, ChevronRight, X, FileText } from 'lucide-react';
import { authFetch } from '@/services/authFetch';
import { API_BASE } from '@/config/api';
import { useNotify } from '@/hooks/useNotify';
import styles from './ReturnsDashboard.module.css';

interface SaleItem { productId: number; nombre: string; cantidad: number; precioUnitario: number; }
interface Sale { id: number; total: number; status: string; fecha: string; sale_items: SaleItem[]; client?: { nombre: string }; }
interface CreditNote { id: number; total: number; motivo: string; estado: string; fecha: string; sale: Sale; client?: { nombre: string }; }

function CreateReturnModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [saleId, setSaleId] = useState('');
  const [sale, setSale] = useState<Sale | null>(null);
  const [searching, setSearching] = useState(false);
  const [reason, setReason] = useState('');
  const [selectedItems, setSelectedItems] = useState<Record<number, number>>({});

  const searchSale = async () => {
    if (!saleId) return;
    setSearching(true);
    try {
      const res = await authFetch(`${API_BASE}/api/sales/${saleId}`);
      if (!res.ok) throw new Error('Venta no encontrada');
      const data = await res.json();
      setSale(data);
      const initial: Record<number, number> = {};
      (data.sale_items || []).forEach((i: SaleItem) => { initial[i.productId] = 0; });
      setSelectedItems(initial);
    } catch (e: any) {
      notify.error(e.message);
    } finally {
      setSearching(false);
    }
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const items = Object.entries(selectedItems)
        .filter(([, qty]) => qty > 0)
        .map(([productId, quantity]) => ({ productId: parseInt(productId), quantity }));
      if (!items.length) throw new Error('Selecciona al menos un producto a devolver');
      const res = await authFetch(`${API_BASE}/returns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ saleId: parseInt(saleId), items, reason }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Error al procesar devolución'); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Nota de crédito creada exitosamente');
      queryClient.invalidateQueries({ queryKey: ['credit-notes'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  const totalRefund = sale?.sale_items
    ? sale.sale_items.reduce((sum, item) => sum + (selectedItems[item.productId] || 0) * item.precioUnitario, 0)
    : 0;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}><RotateCcw size={18} /> Nueva Devolución</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.searchRow}>
            <input
              className={styles.input}
              type="number"
              placeholder="ID de la venta..."
              value={saleId}
              onChange={e => setSaleId(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchSale()}
            />
            <button className={styles.searchBtn} onClick={searchSale} disabled={searching}>
              <Search size={16} /> {searching ? 'Buscando...' : 'Buscar'}
            </button>
          </div>

          {sale && (
            <>
              <div className={styles.saleInfo}>
                <div className={styles.saleInfoRow}>
                  <span className={styles.saleInfoLabel}>Venta #{sale.id}</span>
                  <span className={styles.saleInfoValue}>{sale.client?.nombre || 'Cliente General'}</span>
                </div>
                <div className={styles.saleInfoRow}>
                  <span className={styles.saleInfoLabel}>Estado</span>
                  <span className={sale.status === 'COMPLETADA' ? styles.statusOk : styles.statusWarn}>{sale.status}</span>
                </div>
              </div>

              <div className={styles.itemsSection}>
                <p className={styles.sectionLabel}>Selecciona unidades a devolver:</p>
                {sale.sale_items?.map(item => (
                  <div key={item.productId} className={styles.returnItem}>
                    <div className={styles.returnItemInfo}>
                      <span className={styles.returnItemName}>{item.nombre}</span>
                      <span className={styles.returnItemMeta}>Vendido: {item.cantidad} u. × {item.precioUnitario.toFixed(2)} Bs</span>
                    </div>
                    <div className={styles.qtyControls}>
                      <button className={styles.qtyBtn} onClick={() => setSelectedItems(prev => ({ ...prev, [item.productId]: Math.max(0, (prev[item.productId] || 0) - 1) }))}>−</button>
                      <span className={styles.qtyValue}>{selectedItems[item.productId] || 0}</span>
                      <button className={styles.qtyBtn} onClick={() => setSelectedItems(prev => ({ ...prev, [item.productId]: Math.min(item.cantidad, (prev[item.productId] || 0) + 1) }))}>+</button>
                    </div>
                  </div>
                ))}
              </div>

              <textarea
                className={styles.textarea}
                placeholder="Motivo de la devolución (opcional)..."
                value={reason}
                onChange={e => setReason(e.target.value)}
                rows={2}
              />

              <div className={styles.refundSummary}>
                <span>Total a Reintegrar</span>
                <span className={styles.refundAmount}>{totalRefund.toFixed(2)} Bs</span>
              </div>

              <button
                className={styles.submitBtn}
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || totalRefund === 0}
              >
                {createMutation.isPending ? 'Procesando...' : 'Confirmar Devolución'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ReturnsDashboard() {
  const [showModal, setShowModal] = useState(false);

  const { data: creditNotes = [], isLoading } = useQuery<CreditNote[]>({
    queryKey: ['credit-notes'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/returns`);
      if (!res.ok) throw new Error('Error al cargar notas de crédito');
      return res.json();
    },
  });

  const totalRefunded = creditNotes.reduce((sum, cn) => sum + cn.total, 0);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}><RotateCcw size={22} /> Devoluciones</h1>
          <p className={styles.subtitle}>Gestión de notas de crédito y reintegros de stock</p>
        </div>
        <button className={styles.newBtn} onClick={() => setShowModal(true)}>
          <Plus size={16} /> Nueva Devolución
        </button>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <FileText size={20} className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{creditNotes.length}</p>
            <p className={styles.statLabel}>Total Notas de Crédito</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <AlertTriangle size={20} className={styles.statIcon} style={{ color: '#f59e0b' }} />
          <div>
            <p className={styles.statValue}>{creditNotes.filter(cn => cn.estado === 'APLICADA').length}</p>
            <p className={styles.statLabel}>Aplicadas</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Package size={20} className={styles.statIcon} style={{ color: '#10b981' }} />
          <div>
            <p className={styles.statValue}>{totalRefunded.toFixed(0)} Bs</p>
            <p className={styles.statLabel}>Total Reintegrado</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <span>Nota #</span>
          <span>Venta Orig.</span>
          <span>Cliente</span>
          <span>Motivo</span>
          <span>Total</span>
          <span>Estado</span>
          <span>Fecha</span>
        </div>

        {isLoading ? (
          <div className={styles.emptyState}>Cargando...</div>
        ) : creditNotes.length === 0 ? (
          <div className={styles.emptyState}>
            <RotateCcw size={40} className={styles.emptyIcon} />
            <p>No hay devoluciones registradas</p>
            <button className={styles.newBtnSm} onClick={() => setShowModal(true)}>Crear primera devolución</button>
          </div>
        ) : (
          creditNotes.map(cn => (
            <div key={cn.id} className={styles.tableRow}>
              <span className={styles.noteId}>#{cn.id}</span>
              <span className={styles.cellMuted}>Venta #{cn.sale?.id}</span>
              <span>{cn.client?.nombre || '—'}</span>
              <span className={styles.cellMuted}>{cn.motivo || '—'}</span>
              <span className={styles.amount}>{cn.total.toFixed(2)} Bs</span>
              <span className={cn.estado === 'APLICADA' ? styles.badgeGreen : styles.badgeGray}>{cn.estado}</span>
              <span className={styles.cellMuted}>{new Date(cn.fecha).toLocaleDateString('es-VE')}</span>
            </div>
          ))
        )}
      </div>

      {showModal && <CreateReturnModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
