import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Tag, Plus, Zap, Calendar, Percent, DollarSign, Trash2, X,
  ToggleLeft, ToggleRight, Play, Package, Search, ChevronDown, AlertCircle, Download
} from 'lucide-react';
import { authFetch } from '@/services/authFetch';
import { API_BASE } from '@/config/api';
import { useNotify } from '@/hooks/useNotify';
import styles from './PromotionsDashboard.module.css';

interface Product { id: number; nombre: string; sku: string; precio: number; stock: number; }
interface Promotion {
  id: number; name: string; description?: string; type: string;
  value: number; startDate: string; endDate: string; isActive: boolean;
  products: { productId: number; product: { nombre: string; sku: string } }[];
}
interface SmartRule {
  id: number; conditionType: string; conditionValue: number;
  actionType: string; actionValue: number; isActive: boolean;
  product: { id: number; nombre: string; sku: string; precio: number; stock: number };
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  DISCOUNT_PERCENTAGE: <Percent size={14} />,
  DISCOUNT_FIXED: <DollarSign size={14} />,
  BOGO: <Tag size={14} />,
};
const TYPE_LABELS: Record<string, string> = {
  DISCOUNT_PERCENTAGE: '% Descuento',
  DISCOUNT_FIXED: 'Monto Fijo',
  BOGO: '2x1 (BOGO)',
};

// ===========================
// Modal: Crear Promoción
// ===========================
function CreatePromotionModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [form, setForm] = useState({
    name: '', description: '', type: 'DISCOUNT_PERCENTAGE',
    value: '', startDate: '', endDate: '',
  });
  const [productSearch, setProductSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['products-list-promo'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/products?limit=200`);
      return res.json();
    },
  });

  const filteredProducts = products.filter(p =>
    p.nombre.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error('El nombre es requerido');
      if (!form.value || parseFloat(form.value) <= 0) throw new Error('El valor debe ser mayor a 0');
      if (!form.startDate || !form.endDate) throw new Error('Las fechas son requeridas');
      if (new Date(form.startDate) >= new Date(form.endDate)) throw new Error('La fecha de inicio debe ser anterior a la de fin');

      const res = await authFetch(`${API_BASE}/api/promotions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description || undefined,
          type: form.type,
          value: parseFloat(form.value),
          startDate: form.startDate,
          endDate: form.endDate,
          productIds: selectedIds,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Error al crear promoción'); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Promoción creada exitosamente');
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  const toggleProduct = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}><Tag size={18} /> Nueva Promoción</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <div className={styles.modalBody}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Nombre *</label>
            <input className={styles.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej. Descuento de Temporada" />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Descripción</label>
            <input className={styles.input} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Descripción opcional..." />
          </div>
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Tipo *</label>
              <select className={styles.input} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {Object.entries(TYPE_LABELS).map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>{form.type === 'DISCOUNT_PERCENTAGE' ? 'Porcentaje (%)' : form.type === 'DISCOUNT_FIXED' ? 'Monto Fijo (Bs)' : 'Valor BOGO'} *</label>
              <input className={styles.input} type="number" step="0.01" min="0" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder="0.00" />
            </div>
          </div>
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Fecha Inicio *</label>
              <input className={styles.input} type="datetime-local" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Fecha Fin *</label>
              <input className={styles.input} type="datetime-local" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Productos aplicables ({selectedIds.length} seleccionados)</label>
            <div className={styles.productSearchWrap}>
              <Search size={14} className={styles.searchIcon} />
              <input className={styles.productSearchInput} placeholder="Buscar producto..." value={productSearch} onChange={e => setProductSearch(e.target.value)} />
            </div>
            <div className={styles.productList}>
              {filteredProducts.slice(0, 50).map(p => (
                <div key={p.id} className={`${styles.productItem} ${selectedIds.includes(p.id) ? styles.productItemSelected : ''}`} onClick={() => toggleProduct(p.id)}>
                  <div className={styles.productItemInfo}>
                    <span className={styles.productItemName}>{p.nombre}</span>
                    <span className={styles.productItemSku}>{p.sku} · {p.precio.toFixed(2)} Bs</span>
                  </div>
                  {selectedIds.includes(p.id) && <div className={styles.productItemCheck}>✓</div>}
                </div>
              ))}
              {filteredProducts.length === 0 && <div className={styles.noProducts}>No se encontraron productos</div>}
            </div>
            {selectedIds.length === 0 && <p className={styles.hintText}><AlertCircle size={12} /> Si no seleccionas productos, la promoción aplica a todos</p>}
          </div>

          <button className={styles.submitBtn} onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creando...' : 'Crear Promoción'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Modal: Crear Regla Smart Pricing
// ===========================
function CreateSmartRuleModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [productId, setProductId] = useState('');
  const [conditionType, setConditionType] = useState('LOW_STOCK');
  const [conditionValue, setConditionValue] = useState('');
  const [actionType, setActionType] = useState('DECREASE_PERCENTAGE');
  const [actionValue, setActionValue] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['products-list-smart'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/products?limit=200`);
      return res.json();
    },
  });

  const filtered = products.filter(p =>
    p.nombre.toLowerCase().includes(productSearch.toLowerCase()) || p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  const conditionLabels: Record<string, string> = {
    LOW_STOCK: 'Stock bajo (≤ N unidades)',
    LOW_ROTATION: 'Sin ventas en N días',
    EXPIRING_SOON: 'Vence en N días',
  };
  const actionLabels: Record<string, string> = {
    DECREASE_PERCENTAGE: 'Bajar precio en %',
    INCREASE_PERCENTAGE: 'Subir precio en %',
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!productId) throw new Error('Selecciona un producto');
      if (!conditionValue || parseFloat(conditionValue) <= 0) throw new Error('El valor de condición debe ser mayor a 0');
      if (!actionValue || parseFloat(actionValue) <= 0) throw new Error('El valor de acción debe ser mayor a 0');
      const res = await authFetch(`${API_BASE}/api/promotions/smart-rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: parseInt(productId),
          conditionType, conditionValue: parseFloat(conditionValue),
          actionType, actionValue: parseFloat(actionValue),
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Error al crear regla'); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Regla de Smart Pricing creada');
      queryClient.invalidateQueries({ queryKey: ['smart-rules'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  const selectedProduct = products.find(p => p.id === parseInt(productId));

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}><Zap size={18} /> Nueva Regla Smart Pricing</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <div className={styles.modalBody}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Producto *</label>
            <div className={styles.productSearchWrap}>
              <Search size={14} className={styles.searchIcon} />
              <input className={styles.productSearchInput} placeholder="Buscar producto..." value={productSearch} onChange={e => setProductSearch(e.target.value)} />
            </div>
            {!selectedProduct && (
              <div className={styles.productList} style={{ maxHeight: '160px' }}>
                {filtered.slice(0, 30).map(p => (
                  <div key={p.id} className={`${styles.productItem} ${productId === String(p.id) ? styles.productItemSelected : ''}`} onClick={() => { setProductId(String(p.id)); setProductSearch(p.nombre); }}>
                    <div className={styles.productItemInfo}>
                      <span className={styles.productItemName}>{p.nombre}</span>
                      <span className={styles.productItemSku}>{p.sku} · Stock: {p.stock} · {p.precio.toFixed(2)} Bs</span>
                    </div>
                    {productId === String(p.id) && <div className={styles.productItemCheck}>✓</div>}
                  </div>
                ))}
              </div>
            )}
            {selectedProduct && (
              <div className={styles.selectedProductBadge}>
                <Package size={14} />
                <span>{selectedProduct.nombre} · Stock: {selectedProduct.stock} · {selectedProduct.precio.toFixed(2)} Bs</span>
                <button className={styles.clearProductBtn} onClick={() => { setProductId(''); setProductSearch(''); }}><X size={12} /></button>
              </div>
            )}
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Condición *</label>
              <select className={styles.input} value={conditionType} onChange={e => setConditionType(e.target.value)}>
                {Object.entries(conditionLabels).map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Valor (N) *</label>
              <input className={styles.input} type="number" min="1" value={conditionValue} onChange={e => setConditionValue(e.target.value)} placeholder="Ej. 10" />
            </div>
          </div>

          <div className={styles.rulePreview}>
            <Zap size={14} />
            <span>Si {conditionLabels[conditionType]?.replace('N', conditionValue || 'N')} → {actionLabels[actionType]?.replace('%', `${actionValue || '?'}%`)}</span>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Acción *</label>
              <select className={styles.input} value={actionType} onChange={e => setActionType(e.target.value)}>
                {Object.entries(actionLabels).map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>% de ajuste *</label>
              <input className={styles.input} type="number" min="0.1" step="0.1" value={actionValue} onChange={e => setActionValue(e.target.value)} placeholder="Ej. 5" />
            </div>
          </div>

          <button className={styles.submitBtn} onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creando...' : 'Crear Regla'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Dashboard Principal
// ===========================
export default function PromotionsDashboard() {
  const [tab, setTab] = useState<'promotions' | 'smart'>('promotions');
  const [showNew, setShowNew] = useState(false);
  const [showNewRule, setShowNewRule] = useState(false);
  const queryClient = useQueryClient();
  const notify = useNotify();

  const { data: promotions = [], isLoading: loadingPromos } = useQuery<Promotion[]>({
    queryKey: ['promotions'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/promotions`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const { data: smartRules = [], isLoading: loadingRules } = useQuery<SmartRule[]>({
    queryKey: ['smart-rules'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/promotions/smart-rules/list`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/promotions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar');
    },
    onSuccess: () => { notify.success('Promoción eliminada'); queryClient.invalidateQueries({ queryKey: ['promotions'] }); },
    onError: (e: Error) => notify.error(e.message),
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/promotions/smart-rules/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar');
    },
    onSuccess: () => { notify.success('Regla eliminada'); queryClient.invalidateQueries({ queryKey: ['smart-rules'] }); },
    onError: (e: Error) => notify.error(e.message),
  });

  const toggleSmartRule = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const res = await authFetch(`${API_BASE}/api/promotions/smart-rules/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['smart-rules'] }),
  });

  const applySmartRules = useMutation({
    mutationFn: async () => {
      const res = await authFetch(`${API_BASE}/api/promotions/smart-rules/apply`, { method: 'POST' });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: (data) => {
      notify.success(`Smart Pricing aplicado: ${data.applied} ajuste(s) realizados`);
      queryClient.invalidateQueries({ queryKey: ['smart-rules'] });
    },
    onError: () => notify.error('Error al aplicar reglas'),
  });

  const activePromos = promotions.filter(p => p.isActive && new Date(p.endDate) >= new Date()).length;

  const exportCSV = () => {
    if (tab === 'promotions') {
      const rows = [['ID','Nombre','Tipo','Valor','Inicio','Fin','Activa','Productos']]
        .concat(promotions.map(p => [
          String(p.id), p.name, TYPE_LABELS[p.type] || p.type, String(p.value),
          new Date(p.startDate).toLocaleDateString('es-VE'),
          new Date(p.endDate).toLocaleDateString('es-VE'),
          p.isActive ? 'Sí' : 'No',
          p.products.map(x => x.product.nombre).join('; ') || 'Todos'
        ]));
      const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
      const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      a.download = `promociones_${new Date().toISOString().split('T')[0]}.csv`; a.click();
    } else {
      const rows = [['ID','Producto','Condición','Val.Cond','Acción','Val.Acc','Activa']]
        .concat(smartRules.map(r => [
          String(r.id), r.product.nombre, r.conditionType, String(r.conditionValue),
          r.actionType, String(r.actionValue), r.isActive ? 'Sí' : 'No'
        ]));
      const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
      const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      a.download = `smart_pricing_${new Date().toISOString().split('T')[0]}.csv`; a.click();
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}><Tag size={22} /> Promociones &amp; Smart Pricing</h1>
          <p className={styles.subtitle}>Gestión de descuentos y reglas de precios inteligentes</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className={styles.exportBtn} onClick={exportCSV} title="Exportar CSV">
            <Download size={15} /> CSV
          </button>
          {tab === 'promotions' && (
            <button className={styles.newBtn} onClick={() => setShowNew(true)}><Plus size={16} /> Nueva Promoción</button>
          )}
          {tab === 'smart' && (
            <button className={styles.newBtn} onClick={() => setShowNewRule(true)} style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}>
              <Plus size={16} /> Nueva Regla
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <Tag size={20} className={styles.statIcon} />
          <div><p className={styles.statValue}>{promotions.length}</p><p className={styles.statLabel}>Total Promociones</p></div>
        </div>
        <div className={styles.statCard}>
          <Tag size={20} className={styles.statIcon} style={{ color: '#10b981' }} />
          <div><p className={styles.statValue}>{activePromos}</p><p className={styles.statLabel}>Activas Ahora</p></div>
        </div>
        <div className={styles.statCard}>
          <Zap size={20} className={styles.statIcon} style={{ color: '#f59e0b' }} />
          <div><p className={styles.statValue}>{smartRules.filter(r => r.isActive).length}</p><p className={styles.statLabel}>Reglas Smart Activas</p></div>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === 'promotions' ? styles.tabActive : ''}`} onClick={() => setTab('promotions')}>
          <Tag size={15} /> Promociones
        </button>
        <button className={`${styles.tab} ${tab === 'smart' ? styles.tabActive : ''}`} onClick={() => setTab('smart')}>
          <Zap size={15} /> Smart Pricing
        </button>
      </div>

      {/* ---- Tab: Promotions ---- */}
      {tab === 'promotions' && (
        <div className={styles.promoGrid}>
          {loadingPromos ? <div className={styles.loading}>Cargando...</div> :
            promotions.length === 0 ? (
              <div className={styles.empty} style={{ gridColumn: '1/-1' }}>
                <Tag size={40} />
                <p>No hay promociones creadas</p>
                <button className={styles.newBtn} onClick={() => setShowNew(true)}><Plus size={14} /> Crear primera promoción</button>
              </div>
            ) : (
              promotions.map(promo => {
                const now = new Date();
                const isLive = promo.isActive && new Date(promo.startDate) <= now && new Date(promo.endDate) >= now;
                return (
                  <div key={promo.id} className={`${styles.promoCard} ${isLive ? styles.promoCardActive : ''}`}>
                    <div className={styles.promoCardHeader}>
                      <div className={styles.promoType}>
                        {TYPE_ICONS[promo.type]}
                        <span>{TYPE_LABELS[promo.type]}</span>
                      </div>
                      {isLive && <span className={styles.liveBadge}>● ACTIVA</span>}
                    </div>
                    <h3 className={styles.promoName}>{promo.name}</h3>
                    {promo.description && <p className={styles.promoDesc}>{promo.description}</p>}
                    <div className={styles.promoValue}>
                      <span className={styles.promoValueNum}>{promo.value}</span>
                      <span className={styles.promoValueUnit}>{promo.type === 'DISCOUNT_PERCENTAGE' ? '%' : ' Bs'}</span>
                    </div>
                    <div className={styles.promoDates}>
                      <Calendar size={12} />
                      <span>{new Date(promo.startDate).toLocaleDateString('es-VE')} — {new Date(promo.endDate).toLocaleDateString('es-VE')}</span>
                    </div>
                    {promo.products?.length > 0 && (
                      <div className={styles.promoProducts}>
                        {promo.products.slice(0, 3).map(p => (
                          <span key={p.productId} className={styles.productChip}>{p.product.nombre}</span>
                        ))}
                        {promo.products.length > 3 && <span className={styles.productChipMore}>+{promo.products.length - 3}</span>}
                      </div>
                    )}
                    {promo.products?.length === 0 && <span className={styles.productChipMore}>Aplica a todos los productos</span>}
                    <button className={styles.deleteBtn} onClick={() => { if (confirm('¿Eliminar promoción?')) deleteMutation.mutate(promo.id); }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )
          }
        </div>
      )}

      {/* ---- Tab: Smart Pricing ---- */}
      {tab === 'smart' && (
        <div>
          <div className={styles.smartHeader}>
            <p className={styles.smartDesc}>Las reglas se evalúan automáticamente o puedes ejecutarlas manualmente.</p>
            <button className={styles.applyBtn} onClick={() => applySmartRules.mutate()} disabled={applySmartRules.isPending}>
              <Play size={14} /> {applySmartRules.isPending ? 'Aplicando...' : 'Aplicar Ahora'}
            </button>
          </div>
          <div className={styles.rulesTable}>
            <div className={styles.rulesHeader}>
              <span>Producto</span><span>Condición</span><span>Acción</span><span>Estado</span><span>Eliminar</span>
            </div>
            {loadingRules ? <div className={styles.loading}>Cargando...</div> :
              smartRules.length === 0 ? (
                <div className={styles.empty}>
                  <Zap size={40} />
                  <p>No hay reglas de Smart Pricing</p>
                  <button className={styles.newBtn} onClick={() => setShowNewRule(true)} style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}>
                    <Plus size={14} /> Crear primera regla
                  </button>
                </div>
              ) : (
                smartRules.map(rule => (
                  <div key={rule.id} className={styles.ruleRow} style={{ gridTemplateColumns: '2fr 1fr 1fr 80px 60px' }}>
                    <div>
                      <p className={styles.ruleProd}>{rule.product.nombre}</p>
                      <p className={styles.rulePrice}>Precio: {rule.product.precio.toFixed(2)} Bs | Stock: {rule.product.stock}</p>
                    </div>
                    <span className={styles.ruleCondition}>
                      {rule.conditionType === 'LOW_STOCK' ? `Stock ≤ ${rule.conditionValue}` :
                        rule.conditionType === 'LOW_ROTATION' ? `Sin venta ${rule.conditionValue}d` : `Vence en ${rule.conditionValue}d`}
                    </span>
                    <span className={styles.ruleAction}>
                      {rule.actionType === 'DECREASE_PERCENTAGE' ? `↓ ${rule.actionValue}%` : `↑ ${rule.actionValue}%`}
                    </span>
                    <button className={styles.toggleBtn} onClick={() => toggleSmartRule.mutate({ id: rule.id, isActive: !rule.isActive })}>
                      {rule.isActive ? <ToggleRight size={22} style={{ color: '#10b981' }} /> : <ToggleLeft size={22} style={{ color: '#888' }} />}
                    </button>
                    <button className={styles.deleteBtn} style={{ position: 'static', opacity: 1 }} onClick={() => { if (confirm('¿Eliminar regla?')) deleteRuleMutation.mutate(rule.id); }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )
            }
          </div>
        </div>
      )}

      {showNew && <CreatePromotionModal onClose={() => setShowNew(false)} />}
      {showNewRule && <CreateSmartRuleModal onClose={() => setShowNewRule(false)} />}
    </div>
  );
}
