import React, { useState, useMemo } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  User, 
  Database, 
  ArrowLeft, 
  Clock, 
  Shield, 
  Eye, 
  FileJson,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Monitor,
  Globe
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

  const parseDetails = (details: string | null) => {
    if (!details) return null;
    try {
      return JSON.parse(details);
    } catch (e) {
      return details;
    }
  };

  const renderDiff = (log: AuditLog) => {
    const data = parseDetails(log.detalles);
    if (!data || typeof data !== 'object') {
      return <div className={styles.rawJson}>{log.detalles || 'Sin detalles adicionales'}</div>;
    }

    // Standard structure: { before: {...}, after: {...} }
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

              if (!isChanged && key !== 'id') return null; // Only show changes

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
  };

  const getActionIcon = (action: string) => {
    const a = action.toUpperCase();
    if (a.includes('CREATE') || a.includes('INSERT') || a.includes('NUEVO')) return <CheckCircle2 className="text-green-500" size={18} />;
    if (a.includes('UPDATE') || a.includes('EDIT')) return <RefreshCw className="text-blue-500" size={18} />;
    if (a.includes('DELETE') || a.includes('ELIMINAR')) return <XCircle className="text-red-500" size={18} />;
    return <AlertCircle className="text-amber-500" size={18} />;
  };

  return (
    <div className={styles.auditContainer}>
      <div className={styles.auditHeader}>
        <div className="flex justify-between items-center">
          <div>
            <h1 className={styles.title}>Máquina del Tiempo</h1>
            <p className={styles.subtitle}>Auditoría Forense y Trazabilidad de Datos</p>
          </div>
          <div className="flex gap-4">
             <div className="bg-slate-900/50 p-1 rounded-xl border border-border flex gap-1">
                <button 
                  onClick={() => setActiveTab('logs')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'logs' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <History size={16} className="inline mr-2" />
                  Logs de Actividad
                </button>
                <button 
                  onClick={() => setActiveTab('snapshot')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'snapshot' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <Clock size={16} className="inline mr-2" />
                  Time Machine
                </button>
             </div>
             <button className={styles.btnSecondary} onClick={() => refetch()}>
                <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                Sincronizar
             </button>
          </div>
        </div>

        {activeTab === 'logs' && (
          <div className="flex gap-4 mt-4 animate-in fade-in slide-in-from-top-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Buscar por acción, entidad o detalle..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-card border border-border focus:ring-2 focus:ring-primary/20 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select 
              className="px-4 py-2 rounded-xl bg-card border border-border focus:ring-2 focus:ring-primary/20 outline-none"
              value={filterEntity}
              onChange={(e) => setFilterEntity(e.target.value)}
            >
              <option value="all">Todas las entidades</option>
              {entities.map(e => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {activeTab === 'logs' ? (
        <div className={styles.auditGrid}>
        {/* Timeline List */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>
            <Clock size={20} className="text-primary" />
            Línea de Tiempo de Operaciones
          </div>
          
          <div className={styles.timeline}>
            {filteredLogs.map((log) => (
              <div 
                key={log.id} 
                className={`${styles.logItem} ${selectedLog?.id === log.id ? styles.logItemActive : ''}`}
                onClick={() => setSelectedLog(log)}
              >
                <div className={styles.logTime}>
                  <span className={styles.hour}>
                    {new Date(log.fecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={styles.date}>
                    {new Date(log.fecha).toLocaleDateString([], { day: '2-digit', month: 'short' })}
                  </span>
                  <div className={styles.timelineConnector} />
                </div>

                <div className={styles.logIcon}>
                  {getActionIcon(log.accion)}
                </div>

                <div className={styles.logContent}>
                  <div className={styles.logHeader}>
                    <span className={styles.action}>{log.accion}</span>
                    <span className={styles.entity}>{log.entidad}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <User size={12} className="text-gray-400" />
                    <span className={styles.user}>{log.user?.nombre || 'Usuario Desconocido'}</span>
                  </div>
                  {(log.ipAddress || log.userAgent) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                      {log.ipAddress && (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 3,
                          fontSize: '0.62rem', padding: '1px 6px', borderRadius: 4,
                          background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
                          color: '#818cf8', fontFamily: 'monospace',
                        }}>
                          <Globe size={9} />{log.ipAddress}
                        </span>
                      )}
                      {log.userAgent && (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 3,
                          fontSize: '0.62rem', padding: '1px 6px', borderRadius: 4,
                          background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)',
                          color: '#6ee7b7', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}
                          title={log.userAgent}
                        >
                          <Monitor size={9} />{log.userAgent.split(' ')[0].slice(0, 20)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {filteredLogs.length === 0 && !isLoading && (
              <div className={styles.noSelection}>
                <Search size={48} className="opacity-20" />
                <p>No se encontraron registros de auditoría</p>
              </div>
            )}
          </div>
        </div>

        {/* Forensic Detail */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>
            <Shield size={20} className="text-primary" />
            Detalle Forense
          </div>

          {selectedLog ? (
            <div className={styles.detailView}>
              <div className={styles.detailHeader}>
                <div className={styles.logIcon}>
                  {getActionIcon(selectedLog.accion)}
                </div>
                <div className={styles.detailInfo}>
                  <span className={styles.detailTitle}>{selectedLog.accion}</span>
                  <div className={styles.detailMeta}>
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {formatDateTime(selectedLog.fecha)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Database size={14} /> ID Log: #{selectedLog.id}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">Análisis de Cambios</span>
                {renderDiff(selectedLog)}
              </div>

              <div className="mt-auto p-4 bg-primary/5 rounded-2xl border border-primary/10">
                <div className="flex items-start gap-3">
                  <Shield size={20} className="text-primary mt-1" />
                  <div>
                    <p className="font-bold text-primary text-sm">Registro de Seguridad</p>
                    <p className="text-xs text-primary/70">
                      Este registro es inmutable y está vinculado al usuario {selectedLog.user?.nombre || 'N/A'}. 
                      Cualquier discrepancia debe ser reportada al administrador.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.noSelection}>
              <div className={styles.emptyIcon}>
                <Eye size={32} />
              </div>
              <p className="font-bold">Selecciona un evento</p>
              <p className="text-sm">Explora los detalles forenses y el historial de cambios del registro seleccionado.</p>
            </div>
          )}
        </div>
      </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4">
          <InventorySnapshotView />
        </div>
      )}
    </div>
  );
};

export default AuditDashboard;
