import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { SyncIndicator, LoadingOverlay } from '@/components/shared';
import { useStore } from '@/store/useStore.js';
import { formatPrice } from '@/utils/formatters.js';
import { useClientsQuery } from '@/features/clients/services/useContacts.js';
import { Search, Plus, SlidersHorizontal, Download, Users, ChevronsUpDown, Check, X, Filter } from 'lucide-react';
import { ClientCard } from '../ClientCard/ClientCard.jsx';
import { SimpleGrid } from '@/components/shared';
import clsx from 'clsx';
import styles from './ClientsDashboard.module.css';

export const ClientsDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeClientTab = useStore(state => state.activeClientTab);
  const setActiveClientTab = useStore(state => state.setActiveClientTab);
  const openModal = useStore(state => state.openModal);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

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

      <div className={styles.mainContent}>
        {/* ── HEADING ── */}
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('clients.title')}</h1>
          <p className={styles.subtitle}>{totalClients} {t('sidebar.clients')} • {formatPrice(totalDebt)} {t('common.labels.total_debt')}</p>
        </div>

        {/* ── ACTIONS & SEARCH ── */}
        <div className={styles.headerActions}>
          <div className={clsx(styles.searchBox, isSearchFocused && styles.searchBoxExpanded)}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="text"
              placeholder={t('clients.search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
            />
            {(isSearchFocused || searchTerm) && (
              <button className={styles.clearSearchBtn} onClick={() => { setSearchTerm(''); setIsSearchFocused(false); }}>
                <X size={16} />
              </button>
            )}
          </div>

          {!isSearchFocused && (
            <div className={styles.actionShortcuts}>
              <button
                className={styles.iconActionBtn}
                onClick={() => openModal('clientForm')}
                title={t('clients.add_client')}
              >
                <Plus size={20} />
              </button>
              <button
                className={styles.iconActionBtn}
                onClick={handleExport}
                title={t('common.actions.export')}
              >
                <Download size={20} />
              </button>
              <button
                className={clsx(styles.iconActionBtn, isFilterOpen && styles.activeAction)}
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                title={t('common.actions.filter')}
              >
                <Filter size={20} />
              </button>
            </div>
          )}
        </div>

        {/* ── FILTERS ── */}
        {isFilterOpen && (
          <div className={styles.filterBar}>
            {[
              { id: 'todos', label: t('clients.tabs.all'), icon: '👥' },
              { id: 'al dia', label: t('clients.tabs.up_to_date'), icon: '✅' },
              { id: 'pendiente', label: t('clients.tabs.pending'), icon: '⏳' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveClientTab(tab.id)}
                className={clsx(styles.filterChip, activeClientTab === tab.id && styles.activeChip)}
              >
                <span className={styles.chipIcon}>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className={styles.body}>
          <LoadingOverlay
            isLoading={clientsLoading}
            hasData={clients.length > 0}
            className={styles.loadingOverlay}
          />

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <div style={{ flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
              <SimpleGrid
                items={filteredClients}
                renderItem={(client, index) => (
                  <ClientCard
                    key={client.id}
                    client={client}
                    theme={index % 2 === 0 ? 'light' : 'yellow'}
                  />
                )}
                isLoading={clientsLoading}
              />
            </div>
          </div>

          <div className={styles.tableWrap}>
            <div className={styles.tableInner}>
              <div className={`${styles.thead} ${styles.gridClients}`}>
                <div className="ftui-checkbox" />
                <span className={styles.th}>{t('common.labels.name')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.rif')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.contact')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.balance')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.total')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>Estado <ChevronsUpDown size={12} /></span>
              </div>

              <div className={styles.tbody}>
                {filteredClients.map((client) => {
                  const isActive = selectedId === client.id;
                  return (
                    <div
                      key={client.id}
                      className={`${styles.tr} ${styles.gridClients} ${isActive ? styles.trActive : ''}`}
                      onClick={() => navigate(`/clients/${client.id}`)}
                    >
                      <div
                        className={clsx("ftui-checkbox", isActive && "checked")}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(isActive ? null : client.id);
                        }}
                      >
                        {isActive && <Check size={12} strokeWidth={3} />}
                      </div>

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

                      <span className={clsx(styles.cellData, isActive && styles.cellDataActive)}>
                        {client.rif || '—'}
                      </span>

                      <span className={clsx(styles.cellData, isActive && styles.cellDataActive)}>
                        {client.email || client.telefono || '—'}
                      </span>

                      <span className={styles.cellAmount}>
                        {formatPrice(client.saldo || client.deuda || 0)}
                      </span>

                      <span className={clsx(styles.cellData, isActive && styles.cellDataActive)}>
                        {formatPrice(client.totalCompras || 0)}
                      </span>

                      <div>
                        <span className={clsx(styles.statusPill, isActive && styles.statusActiveRow)} style={!isActive ? undefined : getStatusStyle(client.estado)}>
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

                {filteredClients.length === 0 && !clientsLoading && (
                  <div className={styles.empty}>
                    <Users size={48} style={{ opacity: 0.15 }} />
                    <p className={styles.emptyTitle}>{t('clients.empty.title')}</p>
                    <p className={styles.emptySub}>{t('clients.empty.subtitle')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
