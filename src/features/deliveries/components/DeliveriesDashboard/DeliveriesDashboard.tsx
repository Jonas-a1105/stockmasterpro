import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck, Plus, User, MapPin, Clock, CheckCircle, AlertCircle, Package, X, ChevronDown } from 'lucide-react';
import { authFetch } from '@/services/authFetch';
import { API_BASE } from '@/config/api';
import { useNotify } from '@/hooks/useNotify';
import styles from './DeliveriesDashboard.module.css';

interface Driver { id: number; name: string; phone?: string; vehiclePlate?: string; status: string; }
interface Delivery {
  id: number; status: string; deliveryAddress?: string; deliveryCost: number;
  notes?: string; createdAt: string; deliveryTime?: string;
  sale: { id: number; total: number; client?: { nombre: string; telefono?: string; direccion?: string } };
  driver?: Driver;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDIENTE: { label: 'Pendiente', color: '#f59e0b' },
  PREPARANDO: { label: 'Preparando', color: '#6366f1' },
  EN_CAMINO: { label: 'En Camino', color: '#3b82f6' },
  ENTREGADO: { label: 'Entregado', color: '#10b981' },
  CANCELADO: { label: 'Cancelado', color: '#ef4444' },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABELS[status] || { label: status, color: '#888' };
  return (
    <span className={styles.statusBadge} style={{ color: s.color, background: `${s.color}18` }}>
      {s.label}
    </span>
  );
}

function UpdateStatusModal({ delivery, drivers, onClose }: { delivery: Delivery; drivers: Driver[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [status, setStatus] = useState(delivery.status);
  const [driverId, setDriverId] = useState(delivery.driver?.id?.toString() || '');

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await authFetch(`${API_BASE}/api/deliveries/${delivery.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, driverId: driverId ? parseInt(driverId) : undefined }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Estado actualizado');
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>Actualizar Despacho #{delivery.id}</h3>
          <button className={styles.closeBtn} onClick={onClose}><X size={16} /></button>
        </div>
        <div className={styles.modalBody}>
          <label className={styles.label}>Nuevo Estado</label>
          <select className={styles.select} value={status} onChange={e => setStatus(e.target.value)}>
            {Object.entries(STATUS_LABELS).map(([val, { label }]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
          <label className={styles.label}>Repartidor</label>
          <select className={styles.select} value={driverId} onChange={e => setDriverId(e.target.value)}>
            <option value="">Sin asignar</option>
            {drivers.map(d => <option key={d.id} value={d.id}>{d.name} — {d.vehiclePlate || 'Sin placa'}</option>)}
          </select>
          <button className={styles.submitBtn} onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Guardando...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DeliveriesDashboard() {
  const [filterStatus, setFilterStatus] = useState('');
  const [selected, setSelected] = useState<Delivery | null>(null);
  const notify = useNotify();

  const { data: deliveries = [], isLoading } = useQuery<Delivery[]>({
    queryKey: ['deliveries', filterStatus],
    queryFn: async () => {
      const url = filterStatus ? `${API_BASE}/api/deliveries?status=${filterStatus}` : `${API_BASE}/api/deliveries`;
      const res = await authFetch(url);
      if (!res.ok) throw new Error('Error cargando despachos');
      return res.json();
    },
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ['drivers'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/deliveries/drivers/list`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['deliveries-stats'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/deliveries/stats`);
      return res.json();
    },
  });

  const pending = deliveries.filter(d => d.status === 'PENDIENTE').length;
  const enCamino = deliveries.filter(d => d.status === 'EN_CAMINO').length;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}><Truck size={22} /> Logística & Despachos</h1>
          <p className={styles.subtitle}>Seguimiento de pedidos y repartidores</p>
        </div>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        {[
          { label: 'Total', value: stats?.total ?? deliveries.length, icon: Package, color: '#6366f1' },
          { label: 'Pendientes', value: stats?.pendiente ?? pending, icon: AlertCircle, color: '#f59e0b' },
          { label: 'En Camino', value: stats?.enCamino ?? enCamino, icon: Truck, color: '#3b82f6' },
          { label: 'Entregados', value: stats?.entregado ?? 0, icon: CheckCircle, color: '#10b981' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={styles.statCard}>
            <Icon size={20} style={{ color }} />
            <div>
              <p className={styles.statValue} style={{ color }}>{value}</p>
              <p className={styles.statLabel}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        {['', ...Object.keys(STATUS_LABELS)].map(s => (
          <button
            key={s}
            className={`${styles.filterBtn} ${filterStatus === s ? styles.filterBtnActive : ''}`}
            onClick={() => setFilterStatus(s)}
          >
            {s ? STATUS_LABELS[s].label : 'Todos'}
          </button>
        ))}
      </div>

      {/* Delivery Cards */}
      {isLoading ? (
        <div className={styles.loading}>Cargando despachos...</div>
      ) : deliveries.length === 0 ? (
        <div className={styles.empty}>
          <Truck size={48} className={styles.emptyIcon} />
          <p>No hay despachos {filterStatus ? `con estado "${STATUS_LABELS[filterStatus]?.label}"` : 'registrados'}</p>
        </div>
      ) : (
        <div className={styles.deliveriesGrid}>
          {deliveries.map(d => (
            <div key={d.id} className={styles.deliveryCard} onClick={() => setSelected(d)}>
              <div className={styles.cardHeader}>
                <span className={styles.deliveryId}>Despacho #{d.id}</span>
                <StatusBadge status={d.status} />
              </div>
              <div className={styles.cardBody}>
                <div className={styles.cardRow}>
                  <User size={14} className={styles.cardIcon} />
                  <span>{d.sale?.client?.nombre || 'Cliente General'}</span>
                </div>
                {d.deliveryAddress && (
                  <div className={styles.cardRow}>
                    <MapPin size={14} className={styles.cardIcon} />
                    <span>{d.deliveryAddress}</span>
                  </div>
                )}
                {d.driver && (
                  <div className={styles.cardRow}>
                    <Truck size={14} className={styles.cardIcon} />
                    <span>{d.driver.name} — {d.driver.vehiclePlate || 'Sin placa'}</span>
                  </div>
                )}
                <div className={styles.cardRow}>
                  <Clock size={14} className={styles.cardIcon} />
                  <span>{new Date(d.createdAt).toLocaleDateString('es-VE')}</span>
                </div>
              </div>
              <div className={styles.cardFooter}>
                <span className={styles.saleRef}>Venta #{d.sale?.id}</span>
                <span className={styles.costBadge}>{d.deliveryCost > 0 ? `${d.deliveryCost.toFixed(2)} Bs` : 'Gratis'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <UpdateStatusModal
          delivery={selected}
          drivers={drivers}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
