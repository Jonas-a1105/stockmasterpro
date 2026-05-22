import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  History,
  Search,
  Clock,
  Shield,
  Eye,
  FileJson,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Database,
  Activity,
  AlertTriangle,
  Edit3
} from 'lucide-react';
import { useAuditQuery } from '@/features/reports/services/useAudit';
import { formatDateTime } from '@/utils/formatters';
import styles from './AuditDashboard.module.css';

interface AuditLog {
  id: number;
  userId: number | null;
  accion: string;
  entidad: string;
  detalles: string | null;
  fecha: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  user?: {
    nombre: string;
  };
}

import { InventorySnapshotView } from './InventorySnapshotView';

export const AuditDashboard: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'logs' | 'snapshot'>('logs');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEntity, setFilterEntity] = useState('all');

  const { data: logsData, isLoading, refetch } = useAuditQuery({ limit: 100 });
  const logs = (logsData as AuditLog[]) || [];

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = log.accion.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.entidad.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.detalles?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesEntity = filterEntity === 'all' || log.entidad === filterEntity;
      return matchesSearch && matchesEntity;
    });
  }, [logs, searchTerm, filterEntity]);

  const entities = useMemo(() => {
    const set = new Set(logs.map(l => l.entidad));
    return Array.from(set);
  }, [logs]);

  const stats = useMemo(() => {
    const creates = logs.filter(l => {
      const a = l.accion.toUpperCase();
      return a.includes('CREATE') || a.includes('INSERT') || a.includes('NUEVO');
    }).length;
    const updates = logs.filter(l => {
      const a = l.accion.toUpperCase();
      return a.includes('UPDATE') || a.includes('EDIT') || a.includes('ACTUALIZACIÓN');
    }).length;
    const deletes = logs.filter(l => {
      const a = l.accion.toUpperCase();
      return a.includes('DELETE') || a.includes('ELIMINAR');
    }).length;
    return { total: logs.length, creates, updates, deletes };
  }, [logs]);

  const parseDetails = useCallback((details: string | null) => {
    if (!details) return null;
    try {
      return JSON.parse(details);
    } catch {
      return details;
    }
  }, []);

  const renderDiff = useCallback((log: AuditLog) => {
    const data = parseDetails(log.detalles);
    if (!data || typeof data !== 'object') {
      return <div className={styles.rawJson}>{log.detalles || 'Sin detalles adicionales'}</div>;
    }

    if (data.before || data.after) {
      const allKeys = new Set([
        ...Object.keys(data.before || {}),
        ...Object.keys(data.after || {})
      ]);

      return (
        <div className={styles.diffContainer}>
          <div className={styles.diffHeader}>
            <span>Estado Anterior</span>
            <span>Estado Nuevo</span>
          </div>
          <div className={styles.diffBody}>
            {Array.from(allKeys).map(key => {
              const valOld = data.before?.[key];
              const valNew = data.after?.[key];
              const isChanged = JSON.stringify(valOld) !== JSON.stringify(valNew);

              if (!isChanged && key !== 'id') return null;

              return (
                <div key={key} className={styles.diffRow}>
                  <div className={styles.diffCol}>
                    <span className={styles.diffLabel}>{key}</span>
                    <div className={`${styles.diffValue} ${isChanged ? styles.valOld : styles.valUnchanged}`}>
                      {valOld !== undefined ? String(valOld) : '—'}
                    </div>
                  </div>
                  <div className={styles.diffCol}>
                    <span className={styles.diffLabel}>{key}</span>
                    <div className={`${styles.diffValue} ${isChanged ? styles.valNew : styles.valUnchanged}`}>
                      {valNew !== undefined ? String(valNew) : '—'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className={styles.diffContainer}>
        <div className={styles.diffHeader}>
          <span>Datos del Registro</span>
          <FileJson size={14} />
        </div>
        <div className={styles.diffBody}>
          <pre className={styles.rawJson}>{JSON.stringify(data, null, 2)}</pre>
        </div>
      </div>
    );
  }, [parseDetails]);

  const getActionStyle = (action: string) => {
    const a = action.toUpperCase();
    if (a.includes('CREATE') || a.includes('INSERT') || a.includes('NUEVO')) return styles.iconCreate;
    if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('ACTUALIZACIÓN')) return styles.iconUpdate;
    if (a.includes('DELETE') || a.includes('ELIMINAR')) return styles.iconDelete;
    return styles.iconOther;
  };

  const getActionIcon = (action: string) => {
    const a = action.toUpperCase();
    if (a.includes('CREATE') || a.includes('INSERT') || a.includes('NUEVO')) return <CheckCircle2 size={18} />;
    if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('ACTUALIZACIÓN')) return <Edit3 size={18} />;
    if (a.includes('DELETE') || a.includes('ELIMINAR')) return <XCircle size={18} />;
    return <Activity size={18} />;
  };

  const getTimelineDotColor = (action: string) => {
    const a = action.toUpperCase();
    if (a.includes('CREATE') || a.includes('INSERT') || a.includes('NUEVO')) return styles.dotEmerald;
    if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('ACTUALIZACIÓN')) return styles.dotAmber;
    if (a.includes('DELETE') || a.includes('ELIMINAR')) return styles.dotRose;
    return styles.dotBrand;
  };

  const formatLogTime = (fecha: string) => {
    const d = new Date(fecha);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return {
      label: isToday ? `Hoy a las ${timeStr}` : d.toLocaleDateString([], { day: '2-digit', month: 'short' }) + ` ${timeStr}`,
      isToday
    };
  };

  return (
    <div className={`${styles.container} ${styles.animateIn}`}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.auditTitle}>
            <History size={18} />
            {t('audit.title', 'Auditoría')}
          </h1>
          <p className={styles.subtitle}>{t('audit.subtitle', 'Historial inmutable de eventos procesados en la sucursal actual.')}</p>
        </div>

        <div className={styles.headerActions}>
          <div className={styles.tabSwitcher}>
            <button
              onClick={() => setActiveTab('logs')}
              className={`${styles.tabBtn} ${activeTab === 'logs' ? styles.tabBtnActive : ''}`}
            >
              <Clock size={15} />
              {t('audit.tabs.logs', 'Logs')}
            </button>
            <button
              onClick={() => setActiveTab('snapshot')}
              className={`${styles.tabBtn} ${activeTab === 'snapshot' ? styles.tabBtnActive : ''}`}
            >
              <Database size={15} />
              {t('audit.tabs.snapshot', 'Time Machine')}
            </button>
          </div>
          <button className={styles.syncBtn} onClick={() => refetch()}>
            <RefreshCw size={16} className={isLoading ? styles.syncSpin : ''} />
          </button>
        </div>
      </header>

      {activeTab === 'logs' && (
        <>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconBlue}`}>
                <Database size={22} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>{t('audit.stats.total', 'Total Registros')}</span>
                <div className={styles.statValue}>{stats.total}</div>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconEmerald}`}>
                <CheckCircle2 size={22} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>{t('audit.stats.creates', 'Creaciones')}</span>
                <div className={styles.statValue}>{stats.creates}</div>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconAmber}`}>
                <Edit3 size={22} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>{t('audit.stats.updates', 'Modificaciones')}</span>
                <div className={styles.statValue}>{stats.updates}</div>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconRed}`}>
                <AlertTriangle size={22} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>{t('audit.stats.deletes', 'Eliminaciones')}</span>
                <div className={styles.statValue}>{stats.deletes}</div>
              </div>
            </div>
          </div>

          <div className={styles.filterBar}>
            <div className={styles.searchBox}>
              <Search size={18} className={styles.searchIcon} />
              <input
                type="text"
                placeholder={t('audit.search_placeholder', 'Buscar por acción, entidad o detalle...')}
                className={styles.searchInput}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className={styles.filterSelect}
              value={filterEntity}
              onChange={(e) => setFilterEntity(e.target.value)}
            >
              <option value="all">{t('audit.filter.all', 'Todas las entidades')}</option>
              {entities.map(e => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>
        </>
      )}

      {activeTab === 'logs' ? (
        <div className={styles.auditGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <Clock size={18} className={styles.cardIcon} />
              <span className={styles.cardTitle}>{t('audit.timeline.title', 'Línea de Tiempo de Operaciones')}</span>
            </div>

            <div className={styles.timeline}>
              {filteredLogs.length > 0 ? filteredLogs.map((log) => {
                const timeInfo = formatLogTime(log.fecha);
                return (
                  <div
                    key={log.id}
                    className={`${styles.logItem} ${selectedLog?.id === log.id ? styles.logItemActive : ''}`}
                    onClick={() => setSelectedLog(log)}
                  >
                    <div className={`${styles.timelineDot} ${getTimelineDotColor(log.accion)}`} />
                    <div className={styles.logContent}>
                      <span className={styles.logTimeLabel}>{timeInfo.label}</span>
                      <span className={styles.logAction}>{log.accion}</span>
                      <p className={styles.logDesc}>
                        {log.user?.nombre || 'Usuario Desconocido'} • {log.detalles?.substring(0, 80)}{log.detalles && log.detalles.length > 80 ? '...' : ''}
                      </p>
                    </div>
                  </div>
                );
              }) : (
                <div className={styles.noSelection}>
                  <div className={styles.emptyIcon}>
                    <Search size={28} />
                  </div>
                  <p className={styles.emptyTitle}>{t('audit.empty.title', 'No se encontraron registros')}</p>
                  <p className={styles.emptyDesc}>{t('audit.empty.desc', 'Intenta cambiar los filtros de búsqueda o selecciona otra entidad.')}</p>
                </div>
              )}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <Shield size={18} className={styles.cardIcon} />
              <span className={styles.cardTitle}>{t('audit.detail.title', 'Detalle Forense')}</span>
            </div>

            {selectedLog ? (
              <div className={styles.detailView}>
                <div className={styles.detailHeader}>
                  <div className={`${styles.logIcon} ${getActionStyle(selectedLog.accion)}`}>
                    {getActionIcon(selectedLog.accion)}
                  </div>
                  <div className={styles.detailInfo}>
                    <span className={styles.detailTitle}>{selectedLog.accion}</span>
                    <div className={styles.detailMeta}>
                      <span className={styles.detailMetaItem}>
                        <Clock size={13} /> {formatDateTime(selectedLog.fecha)}
                      </span>
                      <span className={styles.detailMetaItem}>
                        <Database size={13} /> ID #{selectedLog.id}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <span className={styles.changesLabel}>{t('audit.detail.changes', 'Análisis de Cambios')}</span>
                  {renderDiff(selectedLog)}
                </div>

                <div className={styles.securityNote}>
                  <Shield size={18} className={styles.securityIcon} />
                  <div className={styles.securityContent}>
                    <span className={styles.securityTitle}>{t('audit.detail.security_title', 'Registro de Seguridad')}</span>
                    <span className={styles.securityDesc}>
                      {t('audit.detail.security_desc', 'Este registro es inmutable y está vinculado al usuario')} {selectedLog.user?.nombre || 'N/A'}.
                      {t('audit.detail.security_desc_end', 'Cualquier discrepancia debe ser reportada al administrador.')}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.noSelection}>
                <div className={styles.emptyIcon}>
                  <Eye size={28} />
                </div>
                <p className={styles.emptyTitle}>{t('audit.detail.empty_title', 'Selecciona un evento')}</p>
                <p className={styles.emptyDesc}>{t('audit.detail.empty_desc', 'Explora los detalles forenses y el historial de cambios del registro seleccionado.')}</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.animateIn}>
          <InventorySnapshotView />
        </div>
      )}
    </div>
  );
};

export default AuditDashboard;
