import React from 'react';
import styles from './StatsBar.module.css';

interface StatItem {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: number;
  color?: string;
}

interface StatsBarProps {
  stats?: StatItem[];
}

export const StatsBar = ({ stats = [] }: StatsBarProps) => {
  if (!stats || stats.length === 0) return null;

  const renderMicroViz = (stat: StatItem, index: number) => {
    const colorMap: Record<string, string> = {
      success: '#10b981',
      danger: '#ef4444',
      warning: '#f59e0b',
      info: '#0ea5e9',
      default: '#6366f1'
    };
    const color = colorMap[stat.color || 'default'] || colorMap.default;

    const isPercent = String(stat.value).includes('%') || stat.label.toLowerCase().includes('stock') || stat.label.toLowerCase().includes('capaci');
    if (isPercent) {
      const num = parseFloat(String(stat.value).replace(/[^0-9.]/g, '')) || 65;
      const pct = Math.min(Math.max(num, 0), 100);
      const radius = 12;
      const circ = 2 * Math.PI * radius;
      const offset = circ - (pct / 100) * circ;

      return (
        <div className={styles.microVizRing}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <circle cx="14" cy="14" r="12" fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="3" />
            <circle
              cx="14"
              cy="14"
              r="12"
              fill="none"
              stroke={color}
              strokeWidth="3"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              strokeLinecap="round"
              style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset 1s ease' }}
            />
          </svg>
        </div>
      );
    }

    const pointsMap = [
      "0,18 10,12 20,15 30,8 40,4",
      "0,5 10,12 20,8 30,15 40,18",
      "0,15 10,8 20,12 30,5 40,2",
      "0,10 10,14 20,6 30,12 40,5",
      "0,12 10,4 20,15 30,8 40,3"
    ];
    const points = pointsMap[index % pointsMap.length];

    return (
      <div className={styles.microVizSpark}>
        <svg width="45" height="22" viewBox="0 0 42 22" fill="none">
          <path d={`M ${points}`} stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M 0,22 L ${points} L 40,22 Z`} fill={`url(#grad-${index})`} opacity="0.25" />
          <defs>
            <linearGradient id={`grad-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  };

  return (
    <div className={styles.root}>
      <div className={styles.scrollContainer}>
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`${styles.pill} ${stat.color ? styles[stat.color] : ''}`}
          >
            {stat.icon && (
              <div className={styles.iconWrapper}>
                {stat.icon}
              </div>
            )}
            <div className={styles.content}>
              <span className={styles.label}>{stat.label}</span>
              <div className={styles.valueWrapper}>
                <span className={styles.value}>{stat.value}</span>
                {stat.trend !== undefined && (
                  <span className={`${styles.trend} ${stat.trend >= 0 ? styles.trendUp : styles.trendDown}`}>
                    {stat.trend >= 0 ? '↑' : '↓'} {Math.abs(stat.trend)}%
                  </span>
                )}
              </div>
            </div>
            {renderMicroViz(stat, index)}
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsBar;