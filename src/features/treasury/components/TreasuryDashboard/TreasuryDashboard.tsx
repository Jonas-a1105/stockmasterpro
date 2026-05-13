import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Landmark, Plus, ArrowLeftRight, CreditCard, X, Trash2,
  TrendingUp, DollarSign, RefreshCw, CheckCircle, Building2, Download
} from 'lucide-react';
import { authFetch } from '@/services/authFetch';
import { API_BASE } from '@/config/api';
import { useNotify } from '@/hooks/useNotify';
import styles from './TreasuryDashboard.module.css';

interface BankAccount {
  id: number; name: string; accountNumber?: string;
  currency: string; balance: number; isActive: boolean;
  createdAt: string;
}
interface FundTransfer {
  id: number; amount: number; currency: string; reference?: string;
  notes?: string; createdAt: string;
  source: { id: number; name: string };
  destination: { id: number; name: string };
}
interface TreasuryDashboard {
  totalBalance: number;
  accounts: BankAccount[];
  recentTransfers: FundTransfer[];
}

// ===========================
// Modal: Nueva Cuenta
// ===========================
function CreateAccountModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [name, setName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [currency, setCurrency] = useState('VES');
  const [balance, setBalance] = useState('0');

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('El nombre es requerido');
      const res = await authFetch(`${API_BASE}/api/treasury/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          accountNumber: accountNumber || undefined,
          currency,
          balance: parseFloat(balance) || 0,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Error al crear cuenta'); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Cuenta bancaria creada');
      queryClient.invalidateQueries({ queryKey: ['treasury'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}><Building2 size={18} /> Nueva Cuenta Bancaria</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <div className={styles.modalBody}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Nombre de la Cuenta *</label>
            <input className={styles.input} value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Banesco Empresarial" />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Número de Cuenta</label>
            <input className={styles.input} value={accountNumber} onChange={e => setAccountNumber(e.target.value)} placeholder="Ej. 0134-0001-..." />
          </div>
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Moneda *</label>
              <select className={styles.input} value={currency} onChange={e => setCurrency(e.target.value)}>
                <option value="VES">Bolívares (VES)</option>
                <option value="USD">Dólares (USD)</option>
                <option value="EUR">Euros (EUR)</option>
                <option value="COP">Pesos COP</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Saldo Inicial</label>
              <input className={styles.input} type="number" step="0.01" min="0" value={balance} onChange={e => setBalance(e.target.value)} />
            </div>
          </div>
          <button className={styles.submitBtn} onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creando...' : 'Crear Cuenta'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Modal: Nueva Transferencia
// ===========================
function CreateTransferModal({ accounts, onClose }: { accounts: BankAccount[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [sourceId, setSourceId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const sourceAccount = accounts.find(a => a.id === parseInt(sourceId));
  const destAccount = accounts.find(a => a.id === parseInt(destinationId));

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!sourceId) throw new Error('Selecciona la cuenta origen');
      if (!destinationId) throw new Error('Selecciona la cuenta destino');
      if (sourceId === destinationId) throw new Error('Las cuentas deben ser diferentes');
      if (!amount || parseFloat(amount) <= 0) throw new Error('El monto debe ser mayor a 0');
      if (sourceAccount && parseFloat(amount) > sourceAccount.balance) throw new Error('Saldo insuficiente en cuenta origen');

      const res = await authFetch(`${API_BASE}/api/treasury/transfers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: parseInt(sourceId),
          destinationId: parseInt(destinationId),
          amount: parseFloat(amount),
          currency: sourceAccount?.currency || 'VES',
          reference: reference || undefined,
          notes: notes || undefined,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Error al crear transferencia'); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Transferencia realizada exitosamente');
      queryClient.invalidateQueries({ queryKey: ['treasury'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}><ArrowLeftRight size={18} /> Nueva Transferencia</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <div className={styles.modalBody}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Cuenta Origen *</label>
            <select className={styles.input} value={sourceId} onChange={e => setSourceId(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name} — {a.balance.toFixed(2)} {a.currency}</option>
              ))}
            </select>
          </div>

          {sourceAccount && (
            <div className={styles.accountPreview}>
              <Building2 size={14} />
              <span>Disponible: <strong>{sourceAccount.balance.toFixed(2)} {sourceAccount.currency}</strong></span>
            </div>
          )}

          <div className={styles.formGroup}>
            <label className={styles.label}>Cuenta Destino *</label>
            <select className={styles.input} value={destinationId} onChange={e => setDestinationId(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {accounts.filter(a => String(a.id) !== sourceId).map(a => (
                <option key={a.id} value={a.id}>{a.name} — {a.balance.toFixed(2)} {a.currency}</option>
              ))}
            </select>
          </div>

          <div className={styles.transferArrow}>
            <ArrowLeftRight size={20} />
            {sourceAccount && destAccount && (
              <span>{sourceAccount.name} → {destAccount.name}</span>
            )}
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Monto *</label>
              <input className={styles.input} type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Referencia</label>
              <input className={styles.input} value={reference} onChange={e => setReference(e.target.value)} placeholder="Nro. de referencia" />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Notas</label>
            <input className={styles.input} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notas adicionales..." />
          </div>

          <button className={styles.submitBtn} onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Transfiriendo...' : 'Confirmar Transferencia'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Dashboard Principal
// ===========================
export default function TreasuryDashboard() {
  const [tab, setTab] = useState<'accounts' | 'transfers'>('accounts');
  const [showAccount, setShowAccount] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const queryClient = useQueryClient();
  const notify = useNotify();

  const { data: dashboard, isLoading } = useQuery<TreasuryDashboard>({
    queryKey: ['treasury'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/treasury/dashboard`);
      if (!res.ok) throw new Error('Error al cargar tesorería');
      return res.json();
    },
  });

  const { data: transfers = [], isLoading: loadingTransfers } = useQuery<FundTransfer[]>({
    queryKey: ['treasury-transfers'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/treasury/transfers`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/treasury/accounts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar cuenta');
    },
    onSuccess: () => { notify.success('Cuenta eliminada'); queryClient.invalidateQueries({ queryKey: ['treasury'] }); },
    onError: (e: Error) => notify.error(e.message),
  });

  const accounts = dashboard?.accounts ?? [];
  const totalVES = accounts.filter(a => a.currency === 'VES').reduce((sum, a) => sum + a.balance, 0);
  const totalUSD = accounts.filter(a => a.currency === 'USD').reduce((sum, a) => sum + a.balance, 0);

  const exportCSV = () => {
    if (tab === 'accounts') {
      const rows = [['ID','Nombre','Número','Moneda','Balance','Activa']]
        .concat(accounts.map(a => [
          String(a.id), a.name, a.accountNumber || '', a.currency,
          a.balance.toFixed(2), a.isActive ? 'Sí' : 'No'
        ]));
      const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
      const el = document.createElement('a'); el.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      el.download = `cuentas_${new Date().toISOString().split('T')[0]}.csv`; el.click();
    } else {
      const rows = [['ID','Origen','Destino','Monto','Moneda','Referencia','Fecha']]
        .concat(transfers.map(t => [
          String(t.id), t.source.name, t.destination.name,
          t.amount.toFixed(2), t.currency, t.reference || '',
          new Date(t.createdAt).toLocaleDateString('es-VE')
        ]));
      const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
      const el = document.createElement('a'); el.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      el.download = `transferencias_${new Date().toISOString().split('T')[0]}.csv`; el.click();
    }
  };

  const currencyColors: Record<string, string> = {
    VES: '#6366f1', USD: '#10b981', EUR: '#f59e0b', COP: '#3b82f6',
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}><Landmark size={22} /> Tesorería</h1>
          <p className={styles.subtitle}>Gestión de cuentas bancarias y transferencias entre cuentas</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className={styles.exportBtn} onClick={exportCSV} title="Exportar CSV">
            <Download size={15} /> CSV
          </button>
          <button className={styles.secondaryBtn} onClick={() => setShowTransfer(true)}>
            <ArrowLeftRight size={15} /> Transferir
          </button>
          <button className={styles.newBtn} onClick={() => setShowAccount(true)}>
            <Plus size={15} /> Nueva Cuenta
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIconWrap} style={{ background: 'rgba(99,102,241,0.12)' }}>
            <CreditCard size={20} style={{ color: '#6366f1' }} />
          </div>
          <div>
            <p className={styles.statValue}>{accounts.length}</p>
            <p className={styles.statLabel}>Cuentas Registradas</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIconWrap} style={{ background: 'rgba(16,185,129,0.12)' }}>
            <DollarSign size={20} style={{ color: '#10b981' }} />
          </div>
          <div>
            <p className={styles.statValue}>{totalUSD.toFixed(2)}</p>
            <p className={styles.statLabel}>Balance USD</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIconWrap} style={{ background: 'rgba(99,102,241,0.12)' }}>
            <TrendingUp size={20} style={{ color: '#6366f1' }} />
          </div>
          <div>
            <p className={styles.statValue}>{totalVES.toFixed(2)}</p>
            <p className={styles.statLabel}>Balance VES</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIconWrap} style={{ background: 'rgba(245,158,11,0.12)' }}>
            <RefreshCw size={20} style={{ color: '#f59e0b' }} />
          </div>
          <div>
            <p className={styles.statValue}>{transfers.length}</p>
            <p className={styles.statLabel}>Transferencias Totales</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === 'accounts' ? styles.tabActive : ''}`} onClick={() => setTab('accounts')}>
          <Building2 size={15} /> Cuentas
        </button>
        <button className={`${styles.tab} ${tab === 'transfers' ? styles.tabActive : ''}`} onClick={() => setTab('transfers')}>
          <ArrowLeftRight size={15} /> Historial de Transferencias
        </button>
      </div>

      {/* Tab: Accounts */}
      {tab === 'accounts' && (
        isLoading ? <div className={styles.loading}>Cargando cuentas...</div> :
        accounts.length === 0 ? (
          <div className={styles.empty}>
            <Landmark size={48} />
            <p>No hay cuentas bancarias registradas</p>
            <button className={styles.newBtn} onClick={() => setShowAccount(true)}><Plus size={14} /> Crear primera cuenta</button>
          </div>
        ) : (
          <div className={styles.accountsGrid}>
            {accounts.map(account => (
              <div key={account.id} className={styles.accountCard}>
                <div className={styles.accountCardTop}>
                  <div className={styles.accountCurrencyBadge} style={{ background: `${currencyColors[account.currency] || '#6366f1'}20`, color: currencyColors[account.currency] || '#6366f1' }}>
                    {account.currency}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    {account.isActive && <CheckCircle size={14} style={{ color: '#10b981' }} />}
                    <button className={styles.accountDeleteBtn} onClick={() => { if (confirm(`¿Eliminar cuenta "${account.name}"?`)) deleteAccountMutation.mutate(account.id); }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className={styles.accountBank}><Building2 size={16} />{account.name}</div>
                {account.accountNumber && <div className={styles.accountNumber}>{account.accountNumber}</div>}
                <div className={styles.accountBalance}>
                  <span className={styles.accountBalanceValue}>{account.balance.toFixed(2)}</span>
                  <span className={styles.accountBalanceCurrency}>{account.currency}</span>
                </div>
                <div className={styles.accountActions}>
                  <button className={styles.transferFromBtn} onClick={() => setShowTransfer(true)}>
                    <ArrowLeftRight size={13} /> Transferir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Tab: Transfers */}
      {tab === 'transfers' && (
        loadingTransfers ? <div className={styles.loading}>Cargando historial...</div> :
        transfers.length === 0 ? (
          <div className={styles.empty}>
            <ArrowLeftRight size={48} />
            <p>No hay transferencias registradas</p>
          </div>
        ) : (
          <div className={styles.transfersTable}>
            <div className={styles.transfersHeader}>
              <span>Origen</span>
              <span>Destino</span>
              <span>Monto</span>
              <span>Referencia</span>
              <span>Fecha</span>
            </div>
            {transfers.map(t => (
              <div key={t.id} className={styles.transferRow}>
                <div className={styles.transferAccount}>
                  <span className={styles.transferAccountName}>{t.source.name}</span>
                </div>
                <div className={styles.transferAccount}>
                  <ArrowLeftRight size={12} style={{ color: 'var(--text-muted)' }} />
                  <span className={styles.transferAccountName}>{t.destination.name}</span>
                </div>
                <span className={styles.transferAmount}>{t.amount.toFixed(2)} <span className={styles.transferCurrency}>{t.currency}</span></span>
                <span className={styles.transferRef}>{t.reference || '—'}</span>
                <span className={styles.transferDate}>{new Date(t.createdAt).toLocaleDateString('es-VE')}</span>
              </div>
            ))}
          </div>
        )
      )}

      {showAccount && <CreateAccountModal onClose={() => setShowAccount(false)} />}
      {showTransfer && <CreateTransferModal accounts={accounts} onClose={() => setShowTransfer(false)} />}
    </div>
  );
}
