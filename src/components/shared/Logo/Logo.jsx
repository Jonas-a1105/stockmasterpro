import React from 'react';
import styles from './Logo.module.css';

/**
 * StockMaster Pro Logo Component
 * @param {'inline' | 'stacked'} variant - 'inline' = header layout, 'stacked' = splash/loading
 * @param {'sm' | 'md' | 'lg' | 'xl'} size - Controls the icon and text size
 * @param {boolean} showText - Whether to display the application name text
 * @param {string} className - Extra class names
 */
export const Logo = ({ variant = 'inline', size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { icon: 28, text: '1rem', pro: '0.85rem' },
    md: { icon: 36, text: '1.25rem', pro: '1.05rem' },
    lg: { icon: 56, text: '1.75rem', pro: '1.5rem' },
    xl: { icon: 120, text: '3.5rem', pro: '2.8rem' },
  };

  const s = sizeMap[size] || sizeMap.md;

  return (
    <div 
      className={`${styles.root} ${styles[variant]} ${className}`}
      style={{ 
        '--logo-size': `${s.icon}px`,
        '--font-size': s.text,
        '--pro-size': s.pro
      }}
    >
      {/* 3D Cube Icon */}
      <div className={styles.iconWrap}>
        <svg viewBox="0 0 300 300" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.icon}>
          <defs>
            <linearGradient id="logoGlassTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.2)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.02)" />
            </linearGradient>
            <linearGradient id="logoGlassLeft" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.12)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.01)" />
            </linearGradient>
            <linearGradient id="logoGlassRight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.08)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.0)" />
            </linearGradient>
            <linearGradient id="logoEnergyGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="35%" stopColor="#ea580c" />
              <stop offset="65%" stopColor="#ffedd5" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
            <filter id="logoGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="blur1" />
              <feGaussianBlur stdDeviation="3" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Cube back faces */}
          <path d="M150 30 L250 85 L250 195 L150 140 Z" fill="url(#logoGlassRight)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <path d="M150 30 L50 85 L50 195 L150 140 Z" fill="url(#logoGlassLeft)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <path d="M50 195 L150 250 L250 195 L150 140 Z" fill="url(#logoGlassTop)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

          {/* Dark base */}
          <path d="M150 230 L230 185 L150 140 L70 185 Z" fill="#09090c" stroke="rgba(255,255,255,0.2)" strokeWidth="1">
            <animate attributeName="fill" values="#09090c; #1a1005; #09090c" dur="4s" repeatCount="indefinite" />
          </path>
          <path d="M150 230 L230 185 L230 190 L150 235 Z" fill="#000" />
          <path d="M150 230 L70 185 L70 190 L150 235 Z" fill="#050505" />

          {/* Mid platform */}
          <path d="M150 170 L210 135 L150 100 L90 135 Z" fill="rgba(15,15,20,0.8)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />

          {/* Energy cables */}
          <path d="M80 180 L110 170 L130 190 L150 170" stroke="#ea580c" strokeWidth="1" fill="none" filter="url(#logoGlow)" className={styles.cableLeft} />
          <path d="M220 180 L190 160 L170 180 L150 150" stroke="#facc15" strokeWidth="1" fill="none" filter="url(#logoGlow)" className={styles.cableRight} />
          <path d="M150 215 L140 180 L160 140" stroke="#f97316" strokeWidth="1.5" fill="none" filter="url(#logoGlow)" className={styles.cableCenter} />

          {/* Energy nodes */}
          <rect x="75" y="175" width="8" height="8" fill="#facc15" filter="url(#logoGlow)" transform="rotate(45 79 179)" />
          <rect x="145" y="225" width="10" height="10" fill="#ea580c" filter="url(#logoGlow)" transform="rotate(45 150 230)">
            <animate attributeName="opacity" values="1; 0.4; 1" dur="2.5s" repeatCount="indefinite" />
          </rect>
          <rect x="215" y="175" width="8" height="8" fill="#f97316" filter="url(#logoGlow)" transform="rotate(45 219 179)" />

          {/* Front faces (glass) */}
          <path d="M150 30 L250 85 L150 140 L50 85 Z" fill="url(#logoGlassTop)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" style={{ mixBlendMode: 'screen' }} />
          <path d="M50 85 L150 140 L150 250 L50 195 Z" fill="url(#logoGlassLeft)" stroke="rgba(255,255,255,0.4)" strokeWidth="1" style={{ mixBlendMode: 'screen' }} />
          <path d="M150 140 L250 85 L250 195 L150 250 Z" fill="url(#logoGlassRight)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" style={{ mixBlendMode: 'screen' }} />

          {/* Grid lines */}
          <path d="M100 112 L100 220" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <path d="M200 112 L200 220" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          <path d="M100 57 L200 112" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />

          {/* Energy arrow + double check */}
          <path
            d="M75 180 C 130 175, 100 130, 150 115 C 190 100, 175 60, 220 30 L 245 55 L 205 105"
            stroke="url(#logoEnergyGrad)"
            strokeWidth="12"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#logoGlow)"
          />
          <path
            d="M75 180 C 130 175, 100 130, 150 115 C 190 100, 175 60, 220 30 L 245 55 L 205 105"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Second check */}
          <path d="M190 25 L 215 50 L 180 95" stroke="url(#logoEnergyGrad)" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#logoGlow)" />
          <path d="M190 25 L 215 50 L 180 95" stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />

          {/* Glow tips */}
          <circle cx="245" cy="55" r="7" fill="#ffffff" filter="url(#logoGlow)" />
          <circle cx="215" cy="50" r="5" fill="#ffffff" filter="url(#logoGlow)" />
        </svg>
      </div>

      {/* Text */}
      {showText && (
        <div className={`${styles.textWrap} ${styles[`text_${variant}`]}`}>
          <span className={styles.stockmaster}>StockMaster</span>
          <span className={styles.pro}>Pro</span>
        </div>
      )}
    </div>
  );
};

export default Logo;
