import React, { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Users, Star, Medal, BarChart2, Loader2 } from 'lucide-react';
import styles from './LeaderboardWidget.module.css';

interface LeaderEntry {
  rank: number;
  vendedor: string;
  username: string;
  cantidadVentas: number;
  totalVentas: number;
  ticketPromedio: number;
}

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Esta Semana' },
  { value: 'month', label: 'Este Mes' },
];

const MEDAL_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32'];
const MEDAL_ICONS = ['🥇', '🥈', '🥉'];

function getInitials(name: string): string {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
}

function getAvatarColor(name: string): string {
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];
  const idx = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length;
  return colors[idx];
}

export const LeaderboardWidget: React.FC = () => {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('month');
  const [data, setData] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/reports/leaderboard?period=${period}`);
        const json = await res.json();
        setData(Array.isArray(json) ? json : []);
      } catch {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [period]);

  const maxVentas = data[0]?.totalVentas || 1;
  const top3 = data.slice(0, 3);
  const rest = data.slice(3);

  return (
    <div className={styles.widget}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.iconBadge}><Trophy size={18} /></div>
          <div>
            <h3>Leaderboard de Vendedores</h3>
            <p>Ranking por volumen de ventas</p>
          </div>
        </div>
        <div className={styles.periodSelector}>
          {PERIOD_OPTIONS.map(opt => (
            <button
              key={opt.value}
              className={`${styles.periodBtn} ${period === opt.value ? styles.active : ''}`}
              onClick={() => setPeriod(opt.value as typeof period)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className={styles.loader}><Loader2 size={28} className={styles.spin} /></div>
      ) : data.length === 0 ? (
        <div className={styles.empty}>
          <Users size={36} />
          <p>Sin datos para este período</p>
          <span>Realiza ventas con usuario asignado</span>
        </div>
      ) : (
        <>
          {/* Podium — top 3 */}
          {top3.length > 0 && (
            <div className={styles.podium}>
              {/* Reorder: 2nd, 1st, 3rd for visual podium effect */}
              {[top3[1], top3[0], top3[2]].filter(Boolean).map((entry, visualIdx) => {
                const realRank = visualIdx === 0 ? 1 : visualIdx === 1 ? 0 : 2;
                const actualEntry = [top3[1], top3[0], top3[2]][visualIdx];
                if (!actualEntry) return null;
                return (
                  <div
                    key={actualEntry.rank}
                    className={`${styles.podiumCard} ${actualEntry.rank === 1 ? styles.first : ''}`}
                    style={{ '--accent': MEDAL_COLORS[actualEntry.rank - 1] } as any}
                  >
                    {actualEntry.rank === 1 && (
                      <div className={styles.mvpBadge}><Star size={10} /> MVP</div>
                    )}
                    <div className={styles.podiumMedal}>{MEDAL_ICONS[actualEntry.rank - 1]}</div>
                    <div
                      className={styles.podiumAvatar}
                      style={{ background: getAvatarColor(actualEntry.vendedor) }}
                    >
                      {getInitials(actualEntry.vendedor)}
                    </div>
                    <div className={styles.podiumName}>{actualEntry.vendedor.split(' ')[0]}</div>
                    <div className={styles.podiumTotal}>${actualEntry.totalVentas.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</div>
                    <div className={styles.podiumSales}>{actualEntry.cantidadVentas} ventas</div>
                    <div
                      className={styles.podiumBar}
                      style={{ '--h': `${Math.round((actualEntry.totalVentas / maxVentas) * 60) + 20}px` } as any}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Rest of ranking */}
          {rest.length > 0 && (
            <div className={styles.rankList}>
              {rest.map(entry => (
                <div key={entry.rank} className={styles.rankItem}>
                  <div className={styles.rankNum}>#{entry.rank}</div>
                  <div
                    className={styles.rankAvatar}
                    style={{ background: getAvatarColor(entry.vendedor) }}
                  >
                    {getInitials(entry.vendedor)}
                  </div>
                  <div className={styles.rankInfo}>
                    <span className={styles.rankName}>{entry.vendedor}</span>
                    <div className={styles.rankBar}>
                      <div
                        className={styles.rankBarFill}
                        style={{ width: `${(entry.totalVentas / maxVentas) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className={styles.rankStats}>
                    <span className={styles.rankTotal}>${entry.totalVentas.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</span>
                    <span className={styles.rankCount}>{entry.cantidadVentas} ventas</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Summary row */}
          <div className={styles.summary}>
            <div className={styles.sumItem}>
              <BarChart2 size={14} />
              <span>{data.reduce((a, e) => a + e.cantidadVentas, 0)} ventas totales</span>
            </div>
            <div className={styles.sumItem}>
              <TrendingUp size={14} />
              <span>${data.reduce((a, e) => a + e.totalVentas, 0).toLocaleString('es-VE', { minimumFractionDigits: 2 })} generados</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
