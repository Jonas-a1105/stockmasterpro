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
  Globe,
  Send,
  Wifi,
  Eye,
  EyeOff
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

  const [activeTab, setActiveTab] = useState<'general' | 'business' | 'appearance' | 'ticket' | 'system' | 'notifications'>('general');
  const [localSettings, setLocalSettings] = useState(systemSettings);
  const [calcUSD, setCalcUSD] = useState('100');
  const [calcVES, setCalcVES] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isWarmingUp, setIsWarmingUp] = useState(false);

  // Telegram config local state
  const [tgToken, setTgToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [tgSaleAnomaly, setTgSaleAnomaly] = useState(true);
  const [tgLowStock, setTgLowStock] = useState(true);
  const [tgCashClose, setTgCashClose] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; botName?: string; error?: string } | null>(null);
  const [isSavingTg, setIsSavingTg] = useState(false);

  // SMTP config local state
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [isSavingSmtp, setIsSavingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ ok: boolean; message?: string } | null>(null);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);

  // Loyalty config
  const [loyaltyPerDollar, setLoyaltyPerDollar] = useState('1');
  const [loyaltyPointValue, setLoyaltyPointValue] = useState('0.01');
  const [isSavingLoyalty, setIsSavingLoyalty] = useState(false);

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

  const handleSettingChange = (key: string, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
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
          <button
            className={`${styles.tabBtn} ${activeTab === 'notifications' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <Bell size={18} />
            Notificaciones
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
                    <span className={styles.infoValue}>{(import.meta as any).env.MODE.toUpperCase()}</span>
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

        {/* ─── NOTIFICATIONS TAB ─────────────────────────────────────── */}
        {activeTab === 'notifications' && (
          <div className={`${styles.bento} ${styles.tabContent}`}>
            <div className={styles.bentoCol}>
              {/* Telegram Config Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <Send size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>Configuración de Telegram</h3>
                </div>
                <div className={styles.interfaceBody}>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    Recibe alertas automáticas en tu bot de Telegram. Crea un bot con <code>@BotFather</code> y pega el token aquí.
                  </p>

                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Bot Token</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showToken ? 'text' : 'password'}
                        placeholder="123456789:ABCdef..."
                        value={tgToken}
                        onChange={e => setTgToken(e.target.value)}
                        className={styles.inputField}
                        style={{ paddingRight: 40 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken(v => !v)}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Chat ID</label>
                    <input
                      type="text"
                      placeholder="-1001234567890"
                      value={tgChatId}
                      onChange={e => setTgChatId(e.target.value)}
                      className={styles.inputField}
                    />
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Usa <code>@userinfobot</code> o <code>@getidsbot</code> para obtener tu Chat ID
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                    <button
                      className={styles.actionBtn}
                      disabled={isTesting || !tgToken || !tgChatId}
                      onClick={async () => {
                        setIsTesting(true);
                        setTestResult(null);
                        try {
                          const res = await fetch('/api/notifications/test', { method: 'POST' });
                          const data = await res.json();
                          setTestResult(data);
                        } catch (e) {
                          setTestResult({ ok: false, error: 'Error de conexión al servidor' });
                        } finally {
                          setIsTesting(false);
                        }
                      }}
                      style={{ flex: 1 }}
                    >
                      <Wifi size={16} className={isTesting ? styles.spin : ''} />
                      {isTesting ? 'Probando...' : 'Probar Conexión'}
                    </button>

                    <button
                      className={styles.saveBtn}
                      disabled={isSavingTg}
                      onClick={async () => {
                        setIsSavingTg(true);
                        try {
                          await updateSettings({
                            ...localSettings,
                            telegramBotToken: tgToken,
                            telegramChatId: tgChatId,
                            alertOnSaleAnomaly: tgSaleAnomaly,
                            alertOnLowStock: tgLowStock,
                            alertOnCashClose: tgCashClose,
                          } as any);
                          addNotification('Telegram', 'Configuración guardada correctamente', 'success');
                        } catch (e) {
                          addNotification('Error', 'No se pudo guardar la configuración', 'error');
                        } finally {
                          setTimeout(() => setIsSavingTg(false), 800);
                        }
                      }}
                      style={{ flex: 1 }}
                    >
                      {isSavingTg ? <RefreshCw size={16} className={styles.spin} /> : <Save size={16} />}
                      {isSavingTg ? 'Guardando...' : 'Guardar'}
                    </button>
                  </div>

                  {testResult && (
                    <div style={{
                      marginTop: 12,
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: testResult.ok ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                      border: `1px solid ${testResult.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                      fontSize: '0.78rem',
                      color: testResult.ok ? '#10b981' : '#ef4444',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}>
                      {testResult.ok
                        ? <><CheckCircle2 size={15} /> Conectado — Bot: @{testResult.botName}</>
                        : <><AlertTriangle size={15} /> {testResult.error}</>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.bentoCol}>
              {/* Alert Toggles Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <Bell size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>Alertas Automáticas</h3>
                </div>
                <div className={styles.interfaceBody}>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    Activa qué eventos disparan una notificación en Telegram.
                  </p>
                  <Switch
                    enabled={tgSaleAnomaly}
                    onChange={setTgSaleAnomaly}
                    label="⚠️ Venta anómala (más de 3× el promedio diario)"
                  />
                  <Switch
                    enabled={tgLowStock}
                    onChange={setTgLowStock}
                    label="📦 Stock bajo el punto de reorden"
                  />
                  <Switch
                    enabled={tgCashClose}
                    onChange={setTgCashClose}
                    label="🏦 Cierre de caja (Reporte Z)"
                  />
                </div>
              </div>

              {/* Info Card */}
              <div className={styles.card} style={{ marginTop: 16 }}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>
                    <ShieldCheck size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>Cómo Configurar</h3>
                </div>
                <div className={styles.techInfo}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Paso 1</span>
                    <span className={styles.infoValue}>Habla con @BotFather en Telegram</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Paso 2</span>
                    <span className={styles.infoValue}>Escribe /newbot y sigue las instrucciones</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Paso 3</span>
                    <span className={styles.infoValue}>Copia el token y pégalo arriba</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Paso 4</span>
                    <span className={styles.infoValue}>Obtén tu Chat ID con @getidsbot</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Paso 5</span>
                    <span className={styles.infoValue}>Guarda y prueba la conexión</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── SMTP + LOYALTY (pestaña Notificaciones) ── */}
        {activeTab === 'notifications' && (
          <div className={`${styles.bento} ${styles.tabContent}`} style={{ marginTop: 20 }}>
            {/* SMTP Card */}
            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}><Send size={20} /></div>
                  <h3 className={styles.cardTitle}>Correo Electrónico (SMTP)</h3>
                </div>
                <div className={styles.interfaceBody}>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    Configura el servidor SMTP para enviar comprobantes de venta por email.
                  </p>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Servidor SMTP</label>
                    <input className={styles.inputField} placeholder="smtp.gmail.com" value={smtpHost} onChange={e => setSmtpHost(e.target.value)} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className={styles.controlGroup}>
                      <label className={styles.labelMatte}>Puerto</label>
                      <input className={styles.inputField} placeholder="587" value={smtpPort} onChange={e => setSmtpPort(e.target.value)} type="number" />
                    </div>
                    <div className={styles.controlGroup}>
                      <label className={styles.labelMatte}>Remitente (From)</label>
                      <input className={styles.inputField} placeholder="noreply@miempresa.com" value={smtpFrom} onChange={e => setSmtpFrom(e.target.value)} />
                    </div>
                  </div>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Usuario / Email</label>
                    <input className={styles.inputField} placeholder="usuario@gmail.com" value={smtpUser} onChange={e => setSmtpUser(e.target.value)} />
                  </div>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Contraseña de Aplicación</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        className={styles.inputField}
                        type={showSmtpPass ? 'text' : 'password'}
                        placeholder="••••••••••••"
                        value={smtpPass}
                        onChange={e => setSmtpPass(e.target.value)}
                        style={{ paddingRight: 40 }}
                      />
                      <button type="button" onClick={() => setShowSmtpPass(v => !v)}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                        {showSmtpPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                    <button className={styles.actionBtn} style={{ flex: 1 }}
                      disabled={isTestingSmtp || !smtpHost || !smtpUser}
                      onClick={async () => {
                        setIsTestingSmtp(true); setSmtpTestResult(null);
                        try {
                          const res = await fetch('/api/notifications/test-email', { method: 'POST' });
                          const data = await res.json();
                          setSmtpTestResult(data);
                        } catch { setSmtpTestResult({ ok: false, message: 'Error de conexión' }); }
                        finally { setIsTestingSmtp(false); }
                      }}>
                      <Wifi size={16} className={isTestingSmtp ? styles.spin : ''} />
                      {isTestingSmtp ? 'Probando...' : 'Probar SMTP'}
                    </button>
                    <button className={styles.saveBtn} style={{ flex: 1 }} disabled={isSavingSmtp}
                      onClick={async () => {
                        setIsSavingSmtp(true);
                        try {
                          await updateSettings({ ...localSettings, smtpHost, smtpPort: Number(smtpPort), smtpUser, smtpPass, smtpFrom } as any);
                          addNotification('SMTP', 'Configuración de email guardada', 'success');
                        } catch { addNotification('Error', 'No se pudo guardar la configuración SMTP', 'error'); }
                        finally { setTimeout(() => setIsSavingSmtp(false), 800); }
                      }}>
                      {isSavingSmtp ? <RefreshCw size={16} className={styles.spin} /> : <Save size={16} />}
                      {isSavingSmtp ? 'Guardando...' : 'Guardar SMTP'}
                    </button>
                  </div>
                  {smtpTestResult && (
                    <div style={{ marginTop: 10, padding: '10px 14px', borderRadius: 10,
                      background: smtpTestResult.ok ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                      border: `1px solid ${smtpTestResult.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                      fontSize: '0.78rem', color: smtpTestResult.ok ? '#10b981' : '#ef4444',
                      display: 'flex', alignItems: 'center', gap: 8 }}>
                      {smtpTestResult.ok
                        ? <><CheckCircle2 size={15} /> Conexión SMTP exitosa</>
                        : <><AlertTriangle size={15} /> {smtpTestResult.message}</>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Loyalty Card */}
            <div className={styles.bentoCol}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}><TrendingUp size={20} /></div>
                  <h3 className={styles.cardTitle}>Programa de Fidelización</h3>
                </div>
                <div className={styles.interfaceBody}>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                    Configura cuántos puntos gana el cliente por cada dólar y cuánto vale cada punto.
                  </p>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Puntos por $ gastado</label>
                    <input className={styles.inputField} type="number" min="0.1" step="0.5"
                      value={loyaltyPerDollar} onChange={e => setLoyaltyPerDollar(e.target.value)} />
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Ej: 1 → el cliente gana 1 punto por cada $1 de compra
                    </p>
                  </div>
                  <div className={styles.controlGroup}>
                    <label className={styles.labelMatte}>Valor de cada punto (USD)</label>
                    <input className={styles.inputField} type="number" min="0.001" step="0.001"
                      value={loyaltyPointValue} onChange={e => setLoyaltyPointValue(e.target.value)} />
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Ej: 0.01 → 100 puntos = $1.00 de descuento
                    </p>
                  </div>
                  <div style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)',
                    borderRadius: 10, padding: '12px 14px', marginTop: 4,
                    fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <strong style={{ color: '#818cf8' }}>Vista previa:</strong><br />
                    Por compra de $100 → gana{' '}
                    <strong>{Math.floor(100 * parseFloat(loyaltyPerDollar || '1'))} pts</strong><br />
                    100 puntos equivalen a{' '}
                    <strong>${(100 * parseFloat(loyaltyPointValue || '0.01')).toFixed(2)}</strong> de descuento
                  </div>
                  <button className={styles.saveBtn} style={{ marginTop: 16, width: '100%' }}
                    disabled={isSavingLoyalty}
                    onClick={async () => {
                      setIsSavingLoyalty(true);
                      try {
                        await updateSettings({ ...localSettings,
                          loyaltyPointsPerDollar: parseFloat(loyaltyPerDollar),
                          loyaltyPointValue: parseFloat(loyaltyPointValue),
                        } as any);
                        addNotification('Fidelización', 'Configuración de puntos guardada', 'success');
                      } catch { addNotification('Error', 'No se pudo guardar', 'error'); }
                      finally { setTimeout(() => setIsSavingLoyalty(false), 800); }
                    }}>
                    {isSavingLoyalty ? <RefreshCw size={16} className={styles.spin} /> : <Save size={16} />}
                    {isSavingLoyalty ? 'Guardando...' : 'Guardar Configuración'}
                  </button>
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