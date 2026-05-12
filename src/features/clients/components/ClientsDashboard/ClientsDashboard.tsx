import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { SyncIndicator, LoadingOverlay, SimpleGrid, StatsBar } from '@/components/shared';
import { useStore } from '@/store/useStore';
import { formatPrice } from '@/utils/formatters';
import { useClientsQuery } from '@/features/clients/services/useContacts';
import { Search, Plus, Download, Users, X, Filter, TrendingUp } from 'lucide-react';
import { ClientCard } from '../ClientCard/ClientCard';
import { useMobile } from '@/hooks/useMobile';
import { useScrollThreshold } from '@/hooks/useScrollThreshold';
import clsx from 'clsx';
import styles from './ClientsDashboard.module.css';

interface Client {
  id: number | string;
  nombre: string;
  rif: string;
  email?: string;
  telefono?: string;
  estado?: string;
  saldo: number;
}

export const ClientsDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeClientTab = useStore(state => state.activeClientTab);
  const setActiveClientTab = useStore(state => state.setActiveClientTab);
  const openModal = useStore(state => state.openModal);
  const isMobile = useMobile(768);
  const [isScrolled, viewportRef] = useScrollThreshold(100);

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { data: clientsData, isLoading: clientsLoading, isFetching: clientsFetching } = useClientsQuery();
  const clients = (Array.isArray(clientsData) ? clientsData : []) as Client[];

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

  const totalDebt = clients.reduce((acc, c) => {
    const val = typeof c.saldo === 'number' ? c.saldo : parseFloat(String(c.saldo).replace('$', '').replace(',', ''));
    return acc + (isNaN(val) ? 0 : val);
  }, 0);

  const handleExport = () => {
    const headers = [
      t('exports.columns.name'),
      t('exports.columns.rif'),
      t('exports.columns.email'),
      t('exports.columns.phone'),
      'Estado',
      t('exports.columns.balance')
    ];
    const rows = filteredClients.map(c => [
      c.nombre,
      c.rif,
      c.email,
      c.telefono,
      c.estado,
      c.saldo
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `clientes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`${styles.page} ${styles.animateIn}`}>
      <SyncIndicator isFetching={clientsFetching} hasData={clients.length > 0} />

      <div className={styles.mainContent}>
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('clients.title')}</h1>
        </div>

        <StatsBar
          stats={[
            {
              label: t('sidebar.clients'),
              value: clients.length,
              icon: <Users size={18} />,
              color: 'info'
            },
            {
              label: t('common.labels.total_debt'),
              value: formatPrice(totalDebt),
              icon: <TrendingUp size={18} />,
              color: totalDebt > 0 ? 'danger' : 'success'
            },
            {
              label: t('common.labels.pending'),
              value: clients.filter(c => c.estado?.toLowerCase() === 'pendiente').length,
              icon: <X size={18} />,
              color: 'warning'
            },
            {
              label: t('common.labels.up_to_date'),
              value: clients.filter(c => c.estado?.toLowerCase() === 'al dia').length,
              icon: <Users size={18} />,
              color: 'success'
            }
          ]}
        />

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
          <LoadingOverlay isLoading={clientsLoading} hasData={clients.length > 0} className={styles.loadingOverlay} />

          <div className={styles.gridWrapper}>
            <div className={styles.gridContainer}>
              <SimpleGrid
                items={filteredClients}
                renderItem={(client: Client) => (
                  <ClientCard
                    key={client.id}
                    client={client}
                    onSelect={() => navigate(`/clients/${client.id}`)}
                  />
                )}
                isLoading={clientsLoading}
                viewportRef={viewportRef}
              />
            </div>
          </div>
        </div>
      </div>

      {isMobile && isScrolled && createPortal(
        <button
          className={styles.floatingAddFab}
          onClick={() => openModal('clientForm')}
          aria-label={t('clients.add_client')}
        >
          <div className={styles.fabIconWrapper}>
            <Plus size={24} strokeWidth={2.5} />
          </div>
          <span className={styles.fabText}>{t('clients.add_client')}</span>
        </button>,
        document.body
      )}
    </div>
  );
};

export default ClientsDashboard;