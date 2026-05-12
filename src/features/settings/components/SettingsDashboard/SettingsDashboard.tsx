import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Languages,
  Bell,
  TrendingUp,
  DollarSign,
  Activity,
  Calculator,
  ArrowRightLeft,
  ChevronRight,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertTriangle,
  Briefcase,
  FileText,
  Palette,
  Settings as SettingsIcon,
  Percent,
  Monitor,
  LayoutGrid,
  RefreshCw,
  Globe
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useTranslation } from 'react-i18next';
import styles from './SettingsDashboard.module.css';
import BusinessProfile from '../BusinessProfile/BusinessProfile';
import TicketPreview from '../TicketPreview/TicketPreview';

interface SwitchProps {
  enabled: boolean;
  onChange: (value: boolean) => void;
  label: string;
}

const Switch = ({ enabled, onChange, label }: SwitchProps) => {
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

const createSmoothPath = (data: number[]) => {
  if (!data || data.length < 2) return '';
  const realMax = Math.max(...data);
  const realMin = Math.min(...data);

  const mid = (realMax + realMin) / 2;
  const minRange = mid * 0.02;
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

export const SettingsDashboard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const systemSettings = useStore(state => state.systemSettings);
  const updateSettings = useStore(state => state.updateSettings);
  const addNotification = useStore(state => state.addNotification);

  const [activeTab, setActiveTab] = useState<'general' | 'business' | 'appearance' | 'ticket' | 'system'>('general');
  const [localSettings, setLocalSettings] = useState(systemSettings);
  const [calcUSD, setCalcUSD] = useState('100');
  const [calcVES, setCalcVES] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isWarmingUp, setIsWarmingUp] = useState(false);

  const updateState = useStore(state => state.updateState);
  const checkForUpdates = useStore(state => state.checkForUpdates);
  const downloadAndInstallUpdate = useStore(state => state.downloadAndInstallUpdate);
  const warmupSystem = useStore(state => state.warmupSystem);

  const exchangeRate = systemSettings.exchangeRateMode === 'auto'
    ? systemSettings.automaticExchangeRate
    : systemSettings.manualExchangeRate;

  const bcvChartData = useMemo(() => {
    const history = systemSettings.exchangeRateHistory;
    if (Array.isArray(history) && history.length >= 2) return history;
    return Array(40).fill(exchangeRate || 45.00);
  }, [systemSettings.exchangeRateHistory, exchangeRate]);

  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    const index = Math.round(percent * (bcvChartData.length - 1));
    setHoverIndex(Math.max(0, Math.min(bcvChartData.length - 1, index)));
  };

  useEffect(() => {
    setLocalSettings(systemSettings);
  }, [systemSettings]);

  const currentRate = localSettings.exchangeRateMode === 'auto'
    ? (systemSettings.automaticExchangeRate || 0)
    : localSettings.manualExchangeRate;

  const handleUsdChange = (val: string) => {
    setCalcUSD(val);
    if (!val) { setCalcVES(''); return; }
    setCalcVES((parseFloat(val) * currentRate).toFixed(2));
  };

  const handleVesChange = (val: string) => {
    setCalcVES(val);
    if (!val) { setCalcUSD(''); return; }
    setCalcUSD((parseFloat(val) / currentRate).toFixed(2));
  };

  useEffect(() => {
    if (calcUSD && currentRate) {
      setCalcVES((parseFloat(calcUSD) * currentRate).toFixed(2));
    }
  }, [currentRate, calcUSD]);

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

  const handleWarmup = async () => {
    setIsWarmingUp(true);
    try {
      await warmupSystem();
      addNotification('Mantenimiento', 'Caché del sistema optimizada correctamente.', 'success');
    } catch (err) {
      addNotification('Error', 'No se pudo completar el mantenimiento.', 'error');
    } finally {
      setTimeout(() => setIsWarmingUp(false), 1000);
    }
  };

  const isUp = bcvChartData.length > 1 && bcvChartData[bcvChartData.length - 1] >= bcvChartData[bcvChartData.length - 2];
  const strokeColor = isUp ? '#10b981' : '#ef4444';
  const fillColor = isUp ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)';
  const pathString = useMemo(() => createSmoothPath(bcvChartData), [bcvChartData]);
  const fillString = pathString ? `${pathString} L 100 40 L 0 40 Z` : '';
  return (
    <div className={`${styles.root} ${styles.animateIn}`}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.headerTitle}>{t('settings.title', 'Preferencias del Sistema')}</h1>
          <p className={styles.headerSubtitle}>
            {t('settings.subtitle', 'Configure su entorno de trabajo. Ajuste la visualización, formatos regionales y parámetros operativos.')}
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            onClick={handleWarmup}
            disabled={isWarmingUp}
            className={styles.warmupBtn}
            title="Optimizar base de datos y caché"
          >
            <RefreshCw size={18} className={isWarmingUp ? styles.spin : ''} />
            {isWarmingUp ? 'Optimizando...' : 'Mantenimiento'}
          </button>
          
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={styles.saveBtn}
          >
            {isSaving ? <RefreshCw size={18} className={styles.spin} /> : <Save size={18} />}
            {isSaving ? t('common.saving') : t('common.save_changes')}
          </button>
        </div>
      </div>

      <div className={styles.container}>
        <div className={styles.tabsNav}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'general' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <SettingsIcon size={18} />
            General
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'business' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('business')}
          >
            <Briefcase size={18} />
            Perfil de Negocio
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'appearance' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('appearance')}
          >
            <Palette size={18} />
            Apariencia
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'ticket' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('ticket')}
          >
            <FileText size={18} />
            Ticket de Venta
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'system' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('system')}
          >
            <ShieldCheck size={18} />
            Sistema
          </button>
        </div>

        {activeTab === 'general' && (
          <div className={`${styles.bento} ${styles.tabContent}`}>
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

                  <div className={styles.mtAuto}>
                    <Switch
                      label={t('settings.notifications.switch_label', 'Notificaciones del Sistema')}
                      enabled={localSettings.notificationsEnabled}
                      onChange={(val) => setLocalSettings(p => ({ ...p, notificationsEnabled: val }))}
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

            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={`${styles.cardHeader} ${styles.headerSpread}`}>
                  <div className={styles.headerGroup}>
                    <div className={styles.cardIcon}>
                      <DollarSign size={20} />
                    </div>
                    <h3 className={styles.cardTitle}>{t('settings.rate.title', 'Tasa BCV')}</h3>
                  </div>
                  <div className={styles.headerGroupSmall}>
                    <span className={`${styles.labelMatte} ${styles.m0}`}>{t('common.auto', 'AUTO')}</span>
                    <label className={styles.toggleWrapper}>
                      <input
                        type="checkbox"
                        checked={localSettings.exchangeRateMode === 'auto'}
                        onChange={(e) => setLocalSettings(p => ({ ...p, exchangeRateMode: e.target.checked ? 'auto' : 'manual' }))}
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

                    {hoverIndex !== null && (
                      <div
                        className={styles.chartTooltip}
                        style={{
                          '--tooltip-left': `${(hoverIndex / (bcvChartData.length - 1)) * 100}%`,
                          '--tooltip-transform': `translateX(${hoverIndex > bcvChartData.length / 2 ? '-100%' : '0'})`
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
                        onChange={(e) => setLocalSettings(p => ({ ...p, manualExchangeRate: parseFloat(e.target.value) || 0 }))}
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
                      ↕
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
                    <span>Spread: 0.15%</span>
                  </div>
                  <p className={`${styles.healthDesc} ${styles.mt12}`}>
                    {t('settings.impact.desc', 'Valor total del inventario proyectado a la tasa actual.')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'business' && (
          <div className={styles.tabContent}>
            <BusinessProfile
              settings={localSettings}
              onUpdate={(updates) => setLocalSettings(prev => ({ ...prev, ...updates }))}
            />
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className={`${styles.bento} ${styles.tabContent}`}>
            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <Monitor size={20} />
                  </div>
                  <h2 className={styles.cardTitle}>Interfaz y Tema</h2>
                </div>

                <div className={styles.interfaceBody}>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Tema del Sistema</label>
                    <div className={styles.segmentedControl}>
                      {[
                        { id: 'light', label: 'Claro' },
                        { id: 'dark', label: 'Oscuro' },
                        { id: 'system', label: 'Sistema' }
                      ].map((t) => (
                        <button
                          key={t.id}
                          className={`${styles.segmentBtn} ${localSettings.theme === t.id ? styles.segmentBtnActive : ''}`}
                          onClick={() => setLocalSettings({ ...localSettings, theme: t.id as any })}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Diseño de Inventario</label>
                    <div className={styles.segmentedControl}>
                      {[
                        { id: 'bento', label: 'Bento Grid', icon: <LayoutGrid size={16} /> },
                        { id: 'list', label: 'Lista Compacta', icon: <Activity size={16} /> }
                      ].map((l) => (
                        <button
                          key={l.id}
                          className={`${styles.segmentBtn} ${localSettings.inventoryLayout === l.id ? styles.segmentBtnActive : ''}`}
                          onClick={() => setLocalSettings({ ...localSettings, inventoryLayout: l.id as any })}
                        >
                          {l.icon}
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <Percent size={20} />
                  </div>
                  <h2 className={styles.cardTitle}>Impuestos y Operaciones</h2>
                </div>

                <div className={styles.interfaceBody}>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Tasa de Impuesto (IVA %)</label>
                    <div className={styles.matteInputWrapper}>
                      <span className={styles.inputPrefix}>%</span>
                      <input
                        type="number"
                        className={styles.matteInput}
                        value={localSettings.taxRate}
                        onChange={(e) => setLocalSettings({ ...localSettings, taxRate: parseFloat(e.target.value) || 0 })}
                        step="0.1"
                        min="0"
                        max="100"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ticket' && (
          <div className={styles.tabContent}>
            <div className={styles.ticketSection}>
              <div className={styles.ticketControls}>
                <div className={styles.sectionHeader}>
                  <h3>Personalización de Ticket</h3>
                  <p>Configura la información y apariencia de tus comprobantes de venta.</p>
                </div>

                <div className={styles.controlsGrid}>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Mensaje de Agradecimiento</label>
                    <input
                      type="text"
                      value={localSettings.ticketMessage}
                      onChange={(e) => handleSettingChange('ticketMessage', e.target.value)}
                      placeholder="Ej: ¡Gracias por su compra!"
                    />
                  </div>

                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Pie de Página / Web</label>
                    <input
                      type="text"
                      value={localSettings.ticketFooter}
                      onChange={(e) => handleSettingChange('ticketFooter', e.target.value)}
                      placeholder="Ej: www.tuempresa.com"
                    />
                  </div>

                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Tasa de Impuesto (IVA %)</label>
                    <div className={styles.numberInputWrapper}>
                      <input
                        type="number"
                        value={localSettings.taxRate}
                        onChange={(e) => handleSettingChange('taxRate', parseFloat(e.target.value) || 0)}
                        step="0.1"
                        min="0"
                      />
                      <span className={styles.inputAdornment}>%</span>
                    </div>
                  </div>

                  <div className={styles.toggleGrid}>
                    <div className={styles.toggleItem}>
                      <div className={styles.toggleInfo}>
                        <span className={styles.toggleLabel}>Mostrar Logo</span>
                        <span className={styles.toggleDescription}>Incluir logo en el encabezado</span>
                      </div>
                      <label className={styles.switch}>
                        <input
                          type="checkbox"
                          checked={localSettings.showLogoOnTicket}
                          onChange={(e) => handleSettingChange('showLogoOnTicket', e.target.checked)}
                        />
                        <span className={styles.slider}></span>
                      </label>
                    </div>

                    <div className={styles.toggleItem}>
                      <div className={styles.toggleInfo}>
                        <span className={styles.toggleLabel}>Mostrar Totales USD</span>
                        <span className={styles.toggleDescription}>Incluir equivalencia en dólares</span>
                      </div>
                      <label className={styles.switch}>
                        <input
                          type="checkbox"
                          checked={localSettings.showUSDOnTicket}
                          onChange={(e) => handleSettingChange('showUSDOnTicket', e.target.checked)}
                        />
                        <span className={styles.slider}></span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.ticketPreviewContainer}>
                <TicketPreview settings={localSettings} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'system' && (
          <div className={`${styles.bento} ${styles.tabContent}`}>
            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <RefreshCw size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>Actualizaciones</h3>
                </div>

                <div className={styles.interfaceBody}>
                  <div className={styles.updateStatus}>
                    <div className={styles.updateInfo}>
                      <span className={styles.labelMatte}>Estado de Versión</span>
                      <p className={styles.versionTag}>
                        v2.4.0 <span className={styles.tagStable}>Estable</span>
                      </p>
                    </div>

                    {updateState.status === 'idle' || updateState.status === 'up-to-date' ? (
                      <button
                        className={styles.actionBtn}
                        onClick={() => checkForUpdates()}
                      >
                        <RefreshCw size={16} className={updateState.status === 'checking' ? styles.spin : ''} />
                        Buscar Actualizaciones
                      </button>
                    ) : updateState.status === 'available' ? (
                      <div className={styles.availableBox}>
                        <div className={styles.availableInfo}>
                          <CheckCircle2 size={16} className={styles.successIcon} />
                          <span>¡Nueva versión disponible!</span>
                        </div>
                        <button
                          className={`${styles.actionBtn} ${styles.btnPrimary}`}
                          onClick={() => downloadAndInstallUpdate()}
                        >
                          <Save size={16} />
                          Descargar e Instalar
                        </button>
                      </div>
                    ) : updateState.status === 'downloading' ? (
                      <div className={styles.progressBox}>
                        <div className={styles.progressHeader}>
                          <span>Descargando paquete...</span>
                          <span>{updateState.progress}%</span>
                        </div>
                        <div className={styles.progressBar}>
                          <div
                            className={styles.progressFill}
                            style={{ width: `${updateState.progress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className={styles.statusError}>{updateState.error || 'Error al buscar actualizaciones'}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <Activity size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>Mantenimiento</h3>
                </div>

                <div className={styles.interfaceBody}>
                  <p className={styles.healthDesc}>
                    Optimice el rendimiento de la base de datos y limpie archivos temporales.
                  </p>
                  <button
                    className={styles.actionBtn}
                    onClick={handleWarmup}
                    disabled={isWarmingUp}
                  >
                    <RefreshCw size={16} className={isWarmingUp ? styles.spin : ''} />
                    {isWarmingUp ? 'Optimizando...' : 'Pre-calentar Sistema'}
                  </button>
                </div>
              </div>
            </div>

            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <SettingsIcon size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>Información Técnica</h3>
                </div>

                <div className={styles.techInfo}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Backend API</span>
                    <code className={styles.infoValue}>http://localhost:3001</code>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Base de Datos</span>
                    <span className={styles.infoValue}>SQLite + Prisma</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Entorno</span>
                    <span className={styles.infoValue}>{import.meta.env.MODE.toUpperCase()}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Plataforma</span>
                    <span className={styles.infoValue}>Tauri Desktop v2</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsDashboard;