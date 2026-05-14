import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingCart,
  DollarSign,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Bell,
  EyeOff,
  Eye
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { useMobile } from '../../../hooks/useMobile';
import styles from './SidebarToolbar.module.css';

const createSmoothPath = (data: number[]) => {
  if (!data || data.length < 2) return '';
  const realMax = Math.max(...data);
  const realMin = Math.min(...data);
  
  const mid = (realMax + realMin) / 2;
  const minRange = mid * 0.02;
  const range = Math.max(realMax - realMin, minRange);
  const max = mid + range / 2;
  const min = mid - range / 2;

  const points = data.map((val, i) => ({
    x: (i / (data.length - 1)) * 100,
    y: 35 - ((val - min) / range) * 30
  }));

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cp1x = p0.x + (p1.x - p0.x) / 2;
    d += ` C ${cp1x} ${p0.y}, ${cp1x} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
};

export const SidebarToolbar = () => {
  const systemSettings = useStore(state => state.systemSettings);
  const fetchAutomaticRate = useStore(state => state.fetchAutomaticRate);
  const notifications = useStore(state => state.notifications);
  const setNotificationModalOpen = useStore(state => state.setNotificationModalOpen);
  const isShadowMode = useStore(state => state.isShadowMode);
  const setShadowMode = useStore(state => state.setShadowMode);
  
  const unreadCount = notifications.filter(n => !n.read).length;

  const isMobileView = useMobile(1024);

  const exchangeRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate;

  const [bcvStep, setBcvStep] = useState(0);

  const handleBcvStep = (step: number) => {
    setBcvStep(step);
  };

  const bcvChartData = useMemo(() => {
    const history = systemSettings?.exchangeRateHistory;
    if (Array.isArray(history) && history.length >= 2) return history as number[];
    return Array(40).fill(exchangeRate || 45.00);
  }, [systemSettings?.exchangeRateHistory, exchangeRate]);

  const [pulse, setPulse] = useState(false);
  const prevRateRef = useRef(exchangeRate);

  useEffect(() => {
    if (systemSettings?.exchangeRateMode !== 'auto') return;

    const pollInterval = setInterval(() => {
      fetchAutomaticRate();
    }, 60000);

    return () => clearInterval(pollInterval);
  }, [systemSettings?.exchangeRateMode, fetchAutomaticRate]);

  useEffect(() => {
    if (exchangeRate !== prevRateRef.current) {
      setPulse(true);
      prevRateRef.current = exchangeRate;
    }
  }, [exchangeRate]);

  useEffect(() => {
    if (bcvStep === 2) {
      setPulse(false);
    }
  }, [bcvStep]);

  const currentValue = exchangeRate ? exchangeRate.toFixed(2) : '0.00';
  const isUp = bcvChartData.length > 1 && bcvChartData[bcvChartData.length - 1] >= bcvChartData[bcvChartData.length - 2];
  const strokeColor = isUp ? '#10b981' : '#ef4444';
  const fillColor = isUp ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)';

  const pathString = useMemo(() => createSmoothPath(bcvChartData), [bcvChartData]);
  const fillString = pathString ? `${pathString} L 100 40 L 0 40 Z` : '';

  const getStateClass = (step: number) => {
    if (step === 0) return styles.state0;
    if (step === 1) return styles.state1;
    return styles.state2;
  };

  const isInteracted = bcvStep > 0;

  if (isMobileView) return null;

  return (
    <div className={`${styles.toolbar} ${isInteracted ? styles.interacted : ''}`}>
      <div className={styles.dockBg} />

      {/* Shadow Mode Slot */}
      <div className={styles.widgetSlot} style={{  } as React.CSSProperties}>
        <button 
          className={`${styles.iconBtn} ${styles.collapsed} ${isShadowMode ? styles.shadowActive : ''}`}
          onClick={() => setShadowMode(!isShadowMode)}
          title={isShadowMode ? "Modo Entrenamiento Activo" : "Activar Modo Entrenamiento"}
        >
          {isShadowMode ? <EyeOff size={19} color="#ef4444" /> : <Eye size={19} />}
        </button>
      </div>

      <div className={styles.separator} />

      {/* Notification Slot */}
      <div className={styles.widgetSlot} style={{  } as React.CSSProperties}>
        <button 
          className={`${styles.iconBtn} ${styles.collapsed}`}
          onClick={() => setNotificationModalOpen(true)}
          title="Notificaciones"
        >
          <Bell size={19} />
          {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
        </button>
      </div>

      <div className={styles.separator} />

      {/* BCV Slot */}
      <div className={styles.widgetSlot} style={{  } as React.CSSProperties}>
        <div className={`${styles.widgetContainer} ${getStateClass(bcvStep)}`}>
          <div className={styles.widgetHeader}>
            <button
              onClick={(e) => { e.stopPropagation(); handleBcvStep(bcvStep === 0 ? 1 : 0); }}
              className={`${styles.iconBtn} ${bcvStep === 0 ? styles.collapsed : `${styles.expanded} ${styles.bcvExpanded}`}`}
            >
              <DollarSign size={bcvStep === 0 ? 19 : 15} strokeWidth={bcvStep === 0 ? 2 : 2.5} />
              <span className={styles.pulseContainer}>
                {pulse && (
                  <>
                    <span className={`${styles.pulsePing} ${isUp ? styles.up : styles.down}`} />
                    <span className={`${styles.pulseDot} ${isUp ? styles.up : styles.down}`} />
                  </>
                )}
              </span>
            </button>

            <button
              onClick={() => { if (bcvStep !== 0) handleBcvStep(bcvStep === 1 ? 2 : 1); }}
              className={`${styles.summaryBtn} ${bcvStep === 0 ? styles.hidden : styles.visible}`}
            >
              <span className={styles.summaryLabel}>Tasa BCV</span>
              <div className={styles.summaryRight}>
                <span className={`${styles.bcvRateText} ${bcvStep === 1 ? styles.visible : styles.hidden}`}>
                  {currentValue}
                </span>
                <ChevronDown
                  size={16}
                  className={`${styles.chevron} ${bcvStep === 2 ? styles.rotated : ''}`}
                />
              </div>
            </button>
          </div>

          <div className={`${styles.panelWrapper} ${bcvStep === 2 ? styles.open : styles.closed}`}>
            <div className={styles.panelOverflow}>
              <div className={styles.bcvPanelContent}>
                <div className={styles.bcvHeader}>
                  <div className={styles.bcvValueBlock}>
                    <div className={styles.bcvValueRow}>
                      <span className={styles.bcvValue}>{currentValue}</span>
                      <span className={styles.bcvUnit}>Bs./USD</span>
                    </div>
                    <div className={`${styles.bcvTrend} ${isUp ? styles.up : styles.down}`}>
                      {isUp ? <TrendingUp size={13} strokeWidth={2.5} /> : <TrendingDown size={13} strokeWidth={2.5} />}
                      <span>TENDENCIA A LA {isUp ? 'ALZA' : 'BAJA'}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.sparklineWrapper}>
                  <svg className={styles.sparklineSvg} preserveAspectRatio="none" viewBox="0 0 100 40">
                    {fillString && (
                      <path
                        d={fillString}
                        fill={fillColor}
                        className={`${styles.fadeFill} ${styles.livePath}`}
                      />
                    )}
                    <path
                      d={pathString}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      className={`${styles.drawLine} ${styles.livePath}`}
                      style={{  } as React.CSSProperties}
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SidebarToolbar;