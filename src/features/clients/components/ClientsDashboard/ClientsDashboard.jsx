import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { SyncIndicator, LoadingOverlay } from '@/components/shared';
import { useStore } from '@/store/useStore.js';
import { formatPrice } from '@/utils/formatters.js';
import { useClientsQuery } from '@/features/clients/services/useContacts.js';
import { Search, ChevronDown, ChevronsUpDown, Plus, SlidersHorizontal, Download, Users, Check, ArrowLeft } from 'lucide-react';
import { ClientCard } from '../ClientCard/ClientCard.jsx';
import styles from './ClientsDashboard.module.css';

export const ClientsDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { activeClientTab, setActiveClientTab, openModal } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  // Queries
  const { data: clientsData, isLoading: clientsLoading, isFetching: clientsFetching } = useClientsQuery();
  const clients = Array.isArray(clientsData) ? clientsData : [];

  // Filtering logic
  const filteredClients = useMemo(() => {
    return clients.filter(c => {
      const matchesSearch =
        c.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.rif?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const statusMatch = activeClientTab === 'todos' || c.estado?.toLowerCase() === activeClientTab;

      return matchesSearch && statusMatch;
    });
  }, [clients, searchTerm, activeClientTab]);

  // Stats calculation
  const totalClients = clients.length;
  const upToDateClients = clients.filter(c => c.estado?.toUpperCase() === 'AL DIA').length;
  const pendingClients = clients.filter(c => c.estado?.toUpperCase() === 'PENDIENTE').length;
  const totalDebt = clients.reduce((acc, c) => {
    const val = typeof c.saldo === 'number' ? c.saldo : parseFloat(String(c.saldo).replace('$', '').replace(',', ''));
    return acc + (isNaN(val) ? 0 : val);
  }, 0);

  const upToDatePct = totalClients > 0 ? Math.round((upToDateClients / totalClients) * 100) : 0;
  const pendingPct = totalClients > 0 ? Math.round((pendingClients / totalClients) * 100) : 0;

  const handleExport = () => {
    const headers = [
      t('exports.columns.id'),
      t('exports.columns.name'),
      t('exports.columns.rif'),
      t('exports.columns.email'),
      t('exports.columns.phone'),
      'Estado',
      t('exports.columns.balance')
    ];
    const rows = filteredClients.map(c => [
      c.id,
      c.nombre,
      c.rif,
      c.email,
      c.telefono,
      c.estado,
      c.saldo
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${t('exports.filenames.clients')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusClass = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'AL DIA') return styles.statusSuccess;
    if (s === 'PENDIENTE') return styles.statusDanger;
    return styles.statusPending;
  };

  const getStatusStyle = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'AL DIA') return { background: 'rgba(16, 185, 129, 0.15)', color: '#059669' };
    if (s === 'PENDIENTE') return { background: 'rgba(239, 68, 68, 0.15)', color: '#dc2626' };
    return { background: 'rgba(245, 158, 11, 0.15)', color: '#d97706' };
  };

  const getStatusDotStyle = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'AL DIA') return { background: '#10B981' };
    if (s === 'PENDIENTE') return { background: '#ef4444' };
    return { background: '#F59E0B' };
  };

  const getStatusLabel = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'AL DIA') return t('clients.tabs.up_to_date');
    if (s === 'PENDIENTE') return t('clients.tabs.pending');
    return estado || '—';
  };

  // Dynamic bar widths for visual proportion
  const barScale = (pct) => Math.max(64, Math.min(256, (pct / 100) * 256));

  return (
    <div className={`${styles.page} ${styles.animateIn}`}>
      <SyncIndicator isFetching={clientsFetching} hasData={clients.length > 0} />

      <div className={styles.mobileActions}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
        </button>
        <div className={styles.mobileActionsRight}>
          <button className={styles.actionCircle} onClick={() => openModal('clientForm')}>
            <Plus size={18} />
          </button>
          <button className={styles.actionCircle}>
            <SlidersHorizontal size={18} />
          </button>
          <button className={styles.actionPill} onClick={handleExport}>
            <Download size={16} />
            <span>Export</span>
          </button>
        </div>
      </div>

      <h1 className="ftui-heading">{t('clients.title')}</h1>

      <div className={styles.topbar}>
        <div className={styles.bars}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('sidebar.clients')}</span>
            <div className={`${styles.statPill} ${styles.statPillDark}`}>
              <span className={styles.statValue}>{totalClients}</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('clients.tabs.active')}</span>
            <div className={`${styles.statPill} ${styles.statPillYellow}`}>
              <span className={styles.statValue}>{upToDatePct}%</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('clients.tabs.inactive')}</span>
            <div className={`${styles.statPill} ${styles.statPillHatch}`}>
              <span className={styles.statValue}>{pendingPct}%</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('common.labels.total_debt')}</span>
            <div className={`${styles.statPill} ${styles.statPillOutline}`}>
              <span className={styles.statValue}>{formatPrice(totalDebt)}</span>
            </div>
          </div>
        </div>

        <div className={styles.pills}>
          <button className={styles.pill} onClick={() => navigate('/reports')}>
            {t('clients.quick_actions.account_statements')}
            <ChevronDown size={14} className={styles.pillIcon} strokeWidth={2.5} />
          </button>
          <button className={styles.pill} onClick={handleExport}>
            {t('clients.quick_actions.export_list')}
            <ChevronDown size={14} className={styles.pillIcon} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* ── FOLDER TAB UI ── */}
      <div className={styles.folder}>
        <div className={styles.folderHeader}>
          {/* White Tab */}
          <div className={styles.tab}>
            <div className={styles.tabFilters}>
              {['todos', 'al dia', 'pendiente'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveClientTab(tab)}
                  className={`${styles.tabFilter} ${activeClientTab === tab ? styles.tabFilterActive : ''}`}
                >
                  {tab === 'todos'
                    ? t('clients.tabs.all')
                    : tab === 'al dia'
                      ? t('clients.tabs.up_to_date')
                      : t('clients.tabs.pending')}
                  <ChevronDown size={14} className={styles.tabFilterIcon} />
                </button>
              ))}
            </div>

            <div className={styles.search}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder={t('clients.search_placeholder')}
                className={styles.searchInput}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Bézier curve connector */}
            <svg className={styles.tabCurve} viewBox="0 0 48 48" fill="currentColor">
              <path d="M0,0 C0,26.5 21.5,48 48,48 L0,48 Z" />
            </svg>
          </div>

          {/* Floating action buttons */}
          <div className={styles.folderActions}>
            <button
              className={styles.actionBtn}
              title={t('clients.add_client')}
              onClick={() => openModal('clientForm')}
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
            <button className={styles.actionBtn} title="Filtros">
              <SlidersHorizontal size={16} strokeWidth={2.5} />
            </button>
            <button className={styles.actionExport} onClick={handleExport}>
              <Download size={16} strokeWidth={2.5} className={styles.actionExportIcon} />
              Export
            </button>
          </div>
        </div>

        {/* ── TABLE BODY ── */}
        <div className={styles.body}>
          <LoadingOverlay
            isLoading={clientsLoading}
            hasData={clients.length > 0}
            className={styles.loadingOverlay}
          />

          <div className={styles.cardsContainer}>
            {filteredClients.map((client, index) => (
              <ClientCard
                key={client.id}
                client={client}
                theme={index % 2 === 0 ? 'light' : 'yellow'}
              />
            ))}
          </div>

          <div className={styles.tableWrap}>
            <div className={styles.tableInner}>
              {/* Table Header */}
              <div className={`${styles.thead} ${styles.gridClients}`}>
                <div className={styles.checkbox} />
                <span className={styles.th}>{t('common.labels.name')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.rif')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.contact')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.balance')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.total')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>Estado <ChevronsUpDown size={12} /></span>
              </div>

              {/* Table Rows */}
              <div className={styles.tbody}>
                {filteredClients.map((client) => {
                  const isActive = selectedId === client.id;
                  return (
                    <div
                      key={client.id}
                      className={`${styles.tr} ${styles.gridClients} ${isActive ? styles.trActive : ''}`}
                      onClick={() => navigate(`/clients/${client.id}`)}
                    >
                      {/* Checkbox */}
                      <div
                        className={`${styles.checkbox} ${isActive ? styles.checkboxChecked : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(isActive ? null : client.id);
                        }}
                      >
                        {isActive && <Check size={12} strokeWidth={3} />}
                      </div>

                      {/* Client Name + Avatar */}
                      <div className={styles.cellNameWrap}>
                        <div
                          className={styles.avatar}
                          style={{
                            background: isActive ? 'rgba(255,255,255,0.6)' : '#f1f5f9',
                            color: isActive ? '#1A1A1A' : '#64748b'
                          }}
                        >
                          {client.nombre?.charAt(0)?.toUpperCase()}
                        </div>
                        <span className={styles.cellName}>{client.nombre}</span>
                      </div>

                      {/* RIF */}
                      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
                        {client.rif || '—'}
                      </span>

                      {/* Contact (email or phone) */}
                      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
                        {client.email || client.telefono || '—'}
                      </span>

                      {/* Balance */}
                      <span className={styles.cellAmount}>
                        {formatPrice(client.saldo || client.deuda || 0)}
                      </span>

                      {/* Total purchases */}
                      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
                        {formatPrice(client.totalCompras || 0)}
                      </span>

                      {/* Status */}
                      <div>
                        <span className={`${styles.statusPill} ${isActive ? styles.statusActiveRow : ''}`} style={!isActive ? undefined : getStatusStyle(client.estado)}>
                          <div
                            className={styles.statusDot}
                            style={isActive ? { background: 'rgba(0,0,0,0.4)' } : getStatusDotStyle(client.estado)}
                          />
                          {getStatusLabel(client.estado)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Empty state */}
              {filteredClients.length === 0 && !clientsLoading && (
                <div className={styles.empty}>
                  <Users size={48} style={{ opacity: 0.15 }} />
                  <p className={styles.emptyTitle}>{t('clients.empty.title')}</p>
                  <p className={styles.emptySub}>{t('clients.empty.subtitle')}</p>
                </div>
              )}

              {/* Load more / summary */}
              {filteredClients.length > 0 && (
                <button className={styles.loadMore}>
                  {t('clients.tabs.all')} ({filteredClients.length} / {totalClients}) ↓
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
