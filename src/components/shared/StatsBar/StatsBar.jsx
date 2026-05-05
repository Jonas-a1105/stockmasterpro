import React from 'react';
import styles from './StatsBar.module.css';

/**
 * StatsBar - A premium horizontal scrollable bar for statistics pills
 * @param {Array} stats - Array of objects { label, value, icon, trend, color }
 */
export const StatsBar = ({ stats = [] }) => {
  if (!stats || stats.length === 0) return null;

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
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsBar;
