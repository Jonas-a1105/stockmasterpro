import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrendingUp, TrendingDown } from 'lucide-react';
import styles from './TrendTag.module.css';

interface TrendTagProps {
  trend?: 'up' | 'down' | string;
  value?: number | string;
  className?: string;
}

export const TrendTag = ({ trend, value, className = '' }: TrendTagProps) => {
  if (!trend) return null;

  const isUp = trend === 'up';
  const Icon = isUp ? TrendingUp : TrendingDown;

  const displayValue = typeof value === 'number'
    ? `${value > 0 && isUp ? '+' : ''}${value.toFixed(1)}%`
    : value;

  return (
    <div className={`${styles.trendTag} ${isUp ? styles.trendUp : styles.trendDown} ${className}`}>
      <Icon size={10} strokeWidth={3} />
      <span>{displayValue || '0.0%'}</span>
    </div>
  );
};

export default TrendTag;