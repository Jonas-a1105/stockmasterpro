import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Settings, DollarSign, RefreshCw, Bell, ArrowRightLeft,
  Info, TrendingUp, Cpu, Save, Globe, Calculator, Calendar,
  LayoutGrid, List, LayoutList, Package, Activity, ShieldCheck,
  Monitor, Sun, Moon, TrendingDown
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { Button } from '@/components/shared/Button/Button.jsx';
import { formatDateLong } from '@/utils/formatters.js';
import { useTranslation } from 'react-i18next';
import styles from './SettingsDashboard.module.css';

// Helper for smooth chart paths (reused from SidebarToolbar)
const createSmoothPath = (data) => {
  if (!data || data.length < 2) return '';
  const realMax = Math.max(...data);
  const realMin = Math.min(...data);
  
  // Force a minimum range so tiny fluctuations don't look massive
  const mid = (realMax + realMin) / 2;
  const minRange = mid * 0.02; // At least 2% range
  const range = Math.max(realMax - realMin, minRange);
  const max = mid + range / 2;
  const min = mid - range / 2;

  const width = 100;
  const height = 40;

  const points = data.map((val, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - ((val - min) / range) * height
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

const Switch = ({ enabled, onChange, label }) => {
  return (
    <div className={styles.switchRow}>
      <span className={styles.labelMatte}>{label}</span>
      <label className={styles.toggleWrapper}>
        <input 
          type="checkbox" 
          checked={enabled} 
          onChange={(e) => onChange(e.target.checked)}
          className={styles.toggleInput}
        />
        <div className={styles.toggleTrack}>
          <div className={styles.toggleThumb} />
        </div>
      </label>
    </div>
  );
};

export const SettingsDashboard = () => {
  const { t, i18n } = useTranslation();
  const systemSettings = useStore(state => state.systemSettings);
  const updateSettings = useStore(state => state.updateSettings);
  const fetchAutomaticRate = useStore(state => state.fetchAutomaticRate);
  const addNotification = useStore(state => state.addNotification);
  const viewMode = useStore(state => state.viewMode);
  const setViewMode = useStore(state => state.setViewMode);

  const [localSettings, setLocalSettings] = useState(systemSettings);
  const [calcUSD, setCalcUSD] = useState('100');
  const [calcVES, setCalcVES] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const exchangeRate = systemSettings.exchangeRateMode === 'auto'
    ? systemSettings.automaticExchangeRate
    : systemSettings.manualExchangeRate;

  // --- BCV Chart & Interaction Logic ---
  const bcvChartData = useMemo(() => {
    const history = systemSettings.exchangeRateHistory;
    if (Array.isArray(history) && history.length >= 2) return history;
    return Array(40).fill(exchangeRate || 45.00);
  }, [systemSettings.exchangeRateHistory, exchangeRate]);

  const [hoverIndex, setHoverIndex] = useState(null);
  const chartRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    const index = Math.round(percent * (bcvChartData.length - 1));
    setHoverIndex(Math.max(0, Math.min(bcvChartData.length - 1, index)));
  };

  const handleThemeChange = (theme) => {
    console.log('[Settings] Theme change requested:', theme);
    setLocalSettings(p => ({...p, theme}));
    useStore.setState(state => ({
      systemSettings: { ...state.systemSettings, theme }
    }));
  };

  // Sync with Store
  useEffect(() => {
    setLocalSettings(systemSettings);
  }, [systemSettings]);

  const currentRate = localSettings.exchangeRateMode === 'auto'
    ? (systemSettings.automaticExchangeRate || 0)
    : localSettings.manualExchangeRate;

  // Initial calculation and reactivity for calculator
  useEffect(() => {
    if (calcUSD && currentRate) {
      setCalcVES((parseFloat(calcUSD) * currentRate).toFixed(2));
    }
  }, [currentRate]); // Re-calculate if rate changes

  const handleSave = async () => {
    setIsSaving(true);
    const success = await updateSettings(localSettings);
    if (success) {
      addNotification(t('system_notifications.title'), t('notifications.settings_updated'), 'success');
      setTimeout(() => setIsSaving(false), 800);
    } else {
      addNotification(t('common.error'), t('notifications.error_generic'), 'error');
      setIsSaving(false);
    }
  };

  const handleUsdChange = (val) => {
    setCalcUSD(val);
    if (!val) { setCalcVES(''); return; }
    setCalcVES((parseFloat(val) * currentRate).toFixed(2));
  };

  const handleVesChange = (val) => {
    setCalcVES(val);
    if (!val) { setCalcUSD(''); return; }
    setCalcUSD((parseFloat(val) / currentRate).toFixed(2));
  };

  const isUp = bcvChartData.length > 1 && bcvChartData[bcvChartData.length - 1] >= bcvChartData[bcvChartData.length - 2];
  const strokeColor = isUp ? '#10b981' : '#ef4444';
  const fillColor = isUp ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)';
  const pathString = useMemo(() => createSmoothPath(bcvChartData), [bcvChartData]);
  const fillString = pathString ? `${pathString} L 100 40 L 0 40 Z` : '';

  return (
    <div className={`${styles.root} ${styles.animateIn}`}>
      <div className={styles.container}>
        {/* --- PREMIUM HEADER --- */}
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <h1 className={styles.headerTitle}>{t('settings.title', 'Preferencias del Sistema')}</h1>
            <p className={styles.headerSubtitle}>
              {t('settings.subtitle', 'Configure su entorno de trabajo. Ajuste la visualización, formatos regionales y parámetros operativos.')}
            </p>
          </div>

          <div className={styles.headerActions}>
            <button 
              onClick={handleSave} 
              disabled={isSaving}
              className={styles.saveBtn}
            >
              {isSaving ? <RefreshCw size={18} className={styles.spin} /> : <Save size={18} />}
              {isSaving ? t('common.saving') : t('common.save_changes')}
            </button>
          </div>
        </header>

        {/* --- BENTO GRID LAYOUT --- */}
        <div className={styles.bento}>
          
          {/* COLUMN 1: INTERFACE & PREFERENCES */}
          <div className={styles.bentoCol}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardIcon}>
                  <Monitor size={20} />
                </div>
                <h3 className={styles.cardTitle}>{t('settings.preferences.title', 'Ajustes de Interfaz')}</h3>
              </div>
              
              <div className={styles.interfaceBody}>
                <div className={styles.controlGroup}>
                  <label className={styles.labelMatte}>{t('settings.preferences.language_label', 'Idioma del Sistema')}</label>
                  <div className={styles.segmentedControl}>
                    {['es', 'en'].map((lng) => (
                      <button
                        key={lng}
                        onClick={() => i18n.changeLanguage(lng)}
                        className={`${styles.segmentBtn} ${i18n.language.startsWith(lng) ? styles.segmentBtnActive : ''}`}
                      >
                        <Globe size={14} />
                        {t(`settings.preferences.languages.${lng}`, lng === 'es' ? 'Español' : 'English')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.controlGroup}>
                  <label className={styles.labelMatte}>{t('settings.preferences.view_mode', 'Modo de Vista por Defecto')}</label>
                  <div className={styles.segmentedControl}>
                    {[
                      { id: 'grid', icon: LayoutGrid },
                      { id: 'list_simple', icon: List },
                      { id: 'list_detailed', icon: LayoutList }
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => setViewMode(mode.id)}
                        className={`${styles.segmentBtn} ${viewMode === mode.id ? styles.segmentBtnActive : ''}`}
                      >
                        <mode.icon size={18} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.controlGroup}>
                  <label className={styles.labelMatte}>{t('settings.preferences.theme_label', 'Tema de Interfaz')}</label>
                  <div className={styles.segmentedControl}>
                    <button
                      onClick={() => handleThemeChange('light')}
                      className={`${styles.segmentBtn} ${localSettings.theme === 'light' ? styles.segmentBtnActive : ''}`}
                    >
                      <Sun size={16} />
                      {t('settings.preferences.theme_light', 'Claro')}
                    </button>
                    <button
                      onClick={() => handleThemeChange('dark')}
                      className={`${styles.segmentBtn} ${localSettings.theme === 'dark' ? styles.segmentBtnActive : ''}`}
                    >
                      <Moon size={16} />
                      {t('settings.preferences.theme_dark', 'Oscuro')}
                    </button>
                  </div>
                </div>

                <div className={styles.controlGroup}>
                  <label className={styles.labelMatte}>{t('settings.preferences.inventory_layout', 'Estructura de Inventario')}</label>
                  <div className={styles.segmentedControl}>
                    <button
                      onClick={() => setLocalSettings(p => ({...p, inventoryLayout: 'bento'}))}
                      className={`${styles.segmentBtn} ${localSettings.inventoryLayout === 'bento' ? styles.segmentBtnActive : ''}`}
                    >
                      <LayoutGrid size={16} />
                      {t('settings.preferences.inventory_layout_bento', 'Bento')}
                    </button>
                    <button
                      onClick={() => setLocalSettings(p => ({...p, inventoryLayout: 'legacy'}))}
                      className={`${styles.segmentBtn} ${localSettings.inventoryLayout === 'legacy' ? styles.segmentBtnActive : ''}`}
                    >
                      <List size={16} />
                      {t('settings.preferences.inventory_layout_legacy', 'Estándar')}
                    </button>
                  </div>
                </div>

                <div className={styles.mtAuto}>
                   <Switch 
                     label={t('settings.notifications.switch_label', 'Notificaciones del Sistema')}
                     enabled={localSettings.notificationsEnabled}
                     onChange={(val) => setLocalSettings(p => ({...p, notificationsEnabled: val}))}
                   />
                </div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardIcon}>
                  <ShieldCheck size={20} />
                </div>
                <h3 className={styles.cardTitle}>{t('settings.status.health', 'Estado del Sistema')}</h3>
              </div>
              
              <div className={styles.healthStatus}>
                <div className={styles.statusPill}>
                  <div className={styles.pulseContainer}>
                    <div className={styles.pulseRing} />
                    <div className={styles.pulseDot} />
                  </div>
                  <span className={styles.statusText}>{t('settings.status.optimal', 'Estado Óptimo')}</span>
                </div>
                <p className={styles.healthDesc}>
                  {t('settings.status.health_desc', 'Todos los nodos del sistema están conectados y sincronizados correctamente.')}
                </p>
              </div>
            </div>
          </div>

          {/* COLUMN 2: EXCHANGE RATE & CALCULATOR (Main content) */}
          <div className={styles.bentoCol}>
            <div className={styles.card}>
              <div className={styles.cardHeader} style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className={styles.cardIcon}>
                    <DollarSign size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>{t('settings.rate.title', 'Tasa BCV')}</h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                   <span className={styles.labelMatte} style={{ margin: 0 }}>{t('common.auto', 'AUTO')}</span>
                   <label className={styles.toggleWrapper}>
                      <input 
                        type="checkbox" 
                        checked={localSettings.exchangeRateMode === 'auto'}
                        onChange={(e) => setLocalSettings(p => ({...p, exchangeRateMode: e.target.checked ? 'auto' : 'manual'}))}
                        className={styles.toggleInput}
                      />
                      <div className={styles.toggleTrack}>
                        <div className={styles.toggleThumb} />
                      </div>
                   </label>
                </div>
              </div>

              <div className={styles.exchangeBody}>
                <div className={styles.rateDisplay}>
                  <span className={styles.rateValue}>{currentRate.toFixed(2)}</span>
                  <span className={styles.rateUnit}>Bs./USD</span>
                </div>

                <div 
                  className={styles.rateChart}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={() => setHoverIndex(null)}
                  ref={chartRef}
                >
                  <svg className={styles.trendSvg} preserveAspectRatio="none" viewBox="0 0 100 40">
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
                    />
                    
                    {/* Vertical indicator line */}
                    {hoverIndex !== null && (
                      <line
                        x1={(hoverIndex / (bcvChartData.length - 1)) * 100}
                        y1="0"
                        x2={(hoverIndex / (bcvChartData.length - 1)) * 100}
                        y2="40"
                        stroke="rgba(255,255,255,0.3)"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>

                  {/* Tooltip */}
                  {hoverIndex !== null && (
                    <div 
                      className={styles.chartTooltip}
                      style={{ 
                        left: `${(hoverIndex / (bcvChartData.length - 1)) * 100}%`,
                        transform: `translateX(${hoverIndex > bcvChartData.length / 2 ? '-100%' : '0'})`
                      }}
                    >
                      <span className={styles.tooltipValue}>
                        {(bcvChartData[hoverIndex] || 0).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
                
                {localSettings.exchangeRateMode === 'manual' && (
                  <div className={styles.matteInputWrapper}>
                    <span className={styles.inputPrefix}>RATE</span>
                    <input 
                      type="number"
                      value={localSettings.manualExchangeRate}
                      onChange={(e) => setLocalSettings(p => ({...p, manualExchangeRate: parseFloat(e.target.value) || 0}))}
                      className={styles.matteInput}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className={`${styles.card} ${styles.calcCard}`}>
              <div className={styles.cardHeader}>
                <div className={styles.cardIcon}>
                  <Calculator size={20} />
                </div>
                <h3 className={styles.cardTitle}>{t('settings.calculator.title', 'Conversor Rápido')}</h3>
              </div>

              <div className={styles.calcBody}>
                <div className={styles.matteInputWrapper}>
                  <span className={styles.inputPrefix}>USD</span>
                  <input 
                    type="number"
                    value={calcUSD}
                    onChange={(e) => handleUsdChange(e.target.value)}
                    className={styles.matteInput}
                    placeholder="0.00"
                  />
                </div>

                <div className={styles.syncBox}>
                  <div className={styles.syncIcon}>
                    <ArrowRightLeft size={14} style={{ transform: 'rotate(90deg)' }} />
                  </div>
                </div>

                <div className={styles.matteInputWrapper}>
                  <span className={styles.inputPrefix}>VES</span>
                  <input 
                    type="number"
                    value={calcVES}
                    onChange={(e) => handleVesChange(e.target.value)}
                    className={styles.matteInput}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* COLUMN 3: IMPACT & DATA */}
          <div className={styles.bentoCol}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardIcon}>
                  <Activity size={20} />
                </div>
                <h3 className={styles.cardTitle}>{t('settings.impact.title', 'Análisis de Impacto')}</h3>
              </div>
              
              <div className={styles.impactBody}>
                <span className={styles.impactLabel}>{t('settings.impact.label', 'Valor Proyectado')}</span>
                <div className={styles.impactValue}>$12,450</div>
                <div className={styles.impactBadge}>
                  <TrendingUp size={14} />
                  <span>Spread: 0.15%</span>
                </div>
                <p className={styles.healthDesc} style={{ marginTop: '12px' }}>
                  {t('settings.impact.desc', 'Valor total del inventario proyectado a la tasa actual.')}
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
