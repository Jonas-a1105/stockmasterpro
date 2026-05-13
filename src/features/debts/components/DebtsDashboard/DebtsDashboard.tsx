import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Banknote, 
  Search, 
  ArrowUpRight, 
  ArrowDownRight, 
  Users, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Receipt,
  FileText,
  Filter,
  ArrowRightLeft,
  Calendar,
  ChevronRight
} from 'lucide-react';
import { useClientsQuery } from '@/features/clients/services/useContacts';
import { useSuppliersQuery } from '@/features/suppliers/services/useSuppliers';
import { useDebtsStats, useDebtsActivity } from '@/features/debts/services/useDebts';
import { formatPrice } from '@/utils/formatters';
import { LoadingOverlay } from '@/components/shared';
import { useStore } from '@/store/useStore';
import styles from './DebtsDashboard.module.css';

const DebtsDashboard = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'clients' | 'suppliers'>('clients');
  const openModal = useStore(state => state.openModal);
  
  const { data: clientsData, isLoading: loadingClients } = useClientsQuery();
  const { data: suppliersData, isLoading: loadingSuppliers } = useSuppliersQuery();
  const { data: stats, isLoading: loadingStats } = useDebtsStats();
  const { data: activity, isLoading: loadingActivity } = useDebtsActivity(8);

  const clients = Array.isArray(clientsData) ? clientsData : [];
  const suppliers = Array.isArray(suppliersData) ? suppliersData : [];

  const currentItems = useMemo(() => {
    const list = activeTab === 'clients' ? clients : suppliers;
    return list.filter(item => {
      const balance = typeof item.saldo === 'number' ? item.saldo : 0;
      const matchesSearch = item.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           item.rif?.toLowerCase().includes(searchTerm.toLowerCase());
      return balance > 0 && matchesSearch;
    });
  }, [activeTab, clients, suppliers, searchTerm]);

  if (loadingClients || loadingSuppliers || loadingStats) return <LoadingOverlay />;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.headerTitle}>{t('debts.title', 'Gestión de Créditos')}</h1>
          <div className={styles.tabs}>
            <button 
              className={`${styles.tab} ${activeTab === 'clients' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('clients')}
            >
              {t('debts.accounts_receivable', 'Cuentas por Cobrar')}
            </button>
            <button 
              className={`${styles.tab} ${activeTab === 'suppliers' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('suppliers')}
            >
              {t('debts.accounts_payable', 'Cuentas por Pagar')}
            </button>
          </div>
        </div>
        
        <div className={styles.headerRight}>
          <div className="ftui-search-container" style={{ width: '300px' }}>
            <Search size={18} className="ftui-search-icon" />
            <input 
              type="text" 
              placeholder={t('debts.search_placeholder', 'Buscar entidad...')} 
              className="ftui-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="ftui-pill ftui-button-secondary h-shadow-ui" style={{ padding: '0 1.25rem', height: '42px' }}>
            <Filter size={16} />
            {t('common.filter', 'Filtrar')}
          </button>
        </div>
      </header>

      <div className={styles.bentoGrid}>
        <div className={`${styles.bentoItem} ${styles.kpiCard}`}>
          <span className={styles.kpiLabel}>
            <Banknote size={18} />
            {activeTab === 'clients' ? t('debts.total_receivable', 'Total por Cobrar') : t('debts.total_payable', 'Total por Pagar')}
          </span>
          <span className={styles.kpiValue}>
            {formatPrice(activeTab === 'clients' ? stats?.totalReceivable : stats?.totalPayable)}
          </span>
          <div className={`${styles.kpiTrend} ${activeTab === 'clients' ? (stats?.receivableTrend >= 0 ? styles.trendUp : styles.trendDown) : (stats?.payableTrend >= 0 ? styles.trendDown : styles.trendUp)}`}>
            {activeTab === 'clients' ? (stats?.receivableTrend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />) : (stats?.payableTrend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />)}
            <span>{Math.abs(activeTab === 'clients' ? stats?.receivableTrend : stats?.payableTrend)}% vs mes anterior</span>
          </div>
        </div>

        <div className={`${styles.bentoItem} ${styles.kpiCard}`}>
          <span className={styles.kpiLabel}>
            <Users size={18} />
            {activeTab === 'clients' ? t('debts.debtors_count', 'Deudores Activos') : t('debts.creditors_count', 'Acreedores')}
          </span>
          <span className={styles.kpiValue}>
            {activeTab === 'clients' ? stats?.debtorsCount : stats?.creditorsCount}
          </span>
          <div className={`${styles.kpiTrend} styles.trendUp`}>
            <ChevronRight size={14} />
            <span>Gestionar saldos pendientes</span>
          </div>
        </div>

        <div className={`${styles.bentoItem} ${styles.kpiCard}`}>
          <span className={styles.kpiLabel}>
            <AlertCircle size={18} />
            {t('debts.risk_indicator', 'Nivel de Riesgo')}
          </span>
          <span className={styles.kpiValue} style={{ color: (stats?.receivableTrend > 10 ? '#ef4444' : '#10b981') }}>
            {stats?.receivableTrend > 10 ? 'ALTO' : 'ESTABLE'}
          </span>
          <div className={styles.kpiTrend}>
            <Clock size={14} />
            <span>Basado en antigüedad de deuda</span>
          </div>
        </div>

        <div className={`${styles.bentoItem} ${styles.debtorListArea}`}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              <ArrowRightLeft size={20} />
              {activeTab === 'clients' ? t('debts.debtor_list', 'Cartera de Clientes') : t('debts.creditor_list', 'Cartera de Proveedores')}
            </h2>
          </div>

          <div className="ftui-table-container">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('debts.columns.entity', 'Entidad')}</th>
                  <th>{t('debts.columns.balance', 'Saldo Pendiente')}</th>
                  <th>{t('debts.columns.status', 'Estado')}</th>
                  <th style={{ textAlign: 'right' }}>{t('debts.columns.actions', 'Acciones')}</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length > 0 ? currentItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className={styles.clientInfo}>
                        <span className={styles.clientName}>{item.nombre}</span>
                        <span className={styles.clientPhone}>{item.rif}</span>
                      </div>
                    </td>
                    <td>
                      <span className={styles.debtAmount}>{formatPrice(item.saldo)}</span>
                    </td>
                    <td>
                      <span className={`${styles.debtStatus} ${item.saldo > 1000 ? styles.statusOverdue : styles.statusActive}`}>
                        {item.saldo > 1000 ? t('debts.status_overdue', 'Vencido') : t('debts.status_active', 'Al día')}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actions} style={{ justifyContent: 'flex-end' }}>
                        <button 
                          className={styles.actionBtn} 
                          title={t('debts.register_payment', 'Registrar Abono')}
                          onClick={() => openModal(activeTab === 'clients' ? 'clientPayment' : 'supplierPayment', item)}
                        >
                          <Receipt size={16} />
                        </button>
                        <button 
                          className={styles.actionBtn} 
                          title={t('debts.history', 'Ver Historial')}
                          onClick={() => openModal(activeTab === 'clients' ? 'clientStatement' : 'supplierStatement', item)}
                        >
                          <FileText size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '60px' }}>
                      <div style={{ opacity: 0.5 }}>
                        <Banknote size={48} style={{ marginBottom: '12px' }} />
                        <p>{t('debts.no_debts_found', 'No se encontraron saldos pendientes')}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className={`${styles.bentoItem} ${styles.summaryArea}`}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              <Clock size={20} />
              {t('debts.recent_activity', 'Actividad Reciente')}
            </h2>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {activity?.map((act: any) => (
              <div key={act.id} className="ftui-island h-shadow-ui" style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                padding: '12px',
                border: '1px solid rgba(255,255,255,0.05)'
              }}>
                <div style={{ 
                  width: '36px', 
                  height: '36px', 
                  borderRadius: '10px', 
                  background: act.tipo === 'COBRO' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: act.tipo === 'COBRO' ? '#10b981' : '#ef4444'
                }}>
                  {act.tipo === 'COBRO' ? <ArrowDownRight size={18} /> : <ArrowUpRight size={18} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {act.entidad}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={10} />
                    {act.fecha ? new Date(act.fecha).toLocaleDateString() : '--'}
                  </div>
                </div>
                <div style={{ 
                  fontWeight: 700, 
                  fontSize: '0.875rem',
                  color: act.tipo === 'COBRO' ? '#10b981' : '#ef4444'
                }}>
                  {act.tipo === 'COBRO' ? '+' : '-'}{formatPrice(act.monto)}
                </div>
              </div>
            ))}

            {(!activity || activity.length === 0) && !loadingActivity && (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '20px' }}>
                Sin movimientos registrados
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DebtsDashboard;
