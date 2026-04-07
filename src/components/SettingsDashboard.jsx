import { useState, useEffect } from 'react';
import {
  Settings, DollarSign, RefreshCw, Bell, ArrowRightLeft,
  Info, TrendingUp, Cpu, Save, AlertCircle, Globe, Calculator, Calendar
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { Button } from './ui/Button.jsx';
import { formatPrice, formatDateLong } from '../utils/formatters.js';

const Switch = ({ enabled, onChange, label, icon: Icon }) => (
  <div className="flex items-center justify-between p-4 bg-white/50 backdrop-blur-md rounded-system-card border border-slate-200/60 shadow-sm hover:shadow-md transition-all group">
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-system-card ${enabled ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-400'} transition-colors`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-sm font-bold text-slate-900 group-hover:text-brand transition-colors">{label}</p>
        <p className="text-slate-500 matte-label">{enabled ? 'Activado' : 'Desactivado'}</p>
      </div>
    </div>
    <button
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300 focus:outline-none ${enabled ? 'bg-brand' : 'bg-slate-200'
        }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform duration-300 ease-out ${enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
      />
    </button>
  </div>
);

export const SettingsDashboard = () => {
  const { systemSettings, updateSettings, fetchAutomaticRate } = useStore();
  const [localSettings, setLocalSettings] = useState(systemSettings);
  const [calcUSD, setCalcUSD] = useState('');
  const [calcVES, setCalcVES] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Synchronization with Store
  useEffect(() => {
    setLocalSettings(systemSettings);
  }, [systemSettings]);

  const handleSave = async () => {
    setIsSaving(true);
    const success = await updateSettings(localSettings);
    if (success) {
      setTimeout(() => setIsSaving(false), 800);
    } else {
      setIsSaving(false);
    }
  };

  const currentRate = localSettings.exchangeRateMode === 'auto'
    ? (systemSettings.automaticExchangeRate || localSettings.automaticExchangeRate || 0)
    : localSettings.manualExchangeRate;

  const getTimeAgo = (dateString) => {
    if (!dateString) return 'Nunca';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Recién actualizado';
      if (diffMins < 60) return `Hace ${diffMins} min`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `Hace ${diffHours} hr`;
      return date.toLocaleDateString('es-VE');
    } catch (e) {
      return 'N/A';
    }
  };

  // Calculator Logic
  const handleUsdChange = (val) => {
    setCalcUSD(val);
    if (!val) {
      setCalcVES('');
      return;
    }
    const bs = parseFloat(val) * currentRate;
    setCalcVES(bs.toFixed(2));
  };

  const handleVesChange = (val) => {
    setCalcVES(val);
    if (!val) {
      setCalcUSD('');
      return;
    }
    const usd = parseFloat(val) / currentRate;
    setCalcUSD(usd.toFixed(2));
  };

  return (
    <div className="space-y-8 animate-in fade-in transition-all duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Configuración del sistema
            </span>
            <span className="text-slate-400 flex items-center gap-1.5 px-1 text-nowrap matte-label">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.emerald.50)] [--badge-text:theme(colors.emerald.600)] [--badge-border:theme(colors.emerald.100/0.5)]">
              Estado: Óptimo
            </span>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 leading-none mb-2">Panel de Configuración</h1>
          <p className="text-sm text-slate-500 mt-1 matte-label">
            Gestión del Sistema & Parámetros Financieros
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="px-6 py-3 shadow-lg shadow-brand/20"
          icon={isSaving ? RefreshCw : Save}
          iconClassName={isSaving ? 'animate-spin' : ''}
        >
          {isSaving ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Main Settings Column */}
        <div className="space-y-8">
          {/* Exchange Rate Card */}
          <div className="bg-slate-50 rounded-system-card p-8 border border-slate-200 shadow-sm relative overflow-hidden group">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-system-card">
                  <DollarSign size={20} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Tasa de Cambio</h3>
              </div>
              <div className={`px-3 py-1 rounded-full matte-label ${localSettings.exchangeRateMode === 'auto' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                }`}>
                {localSettings.exchangeRateMode === 'auto' ? 'Sincronizado' : 'Manual'}
              </div>
            </div>

            <div className="space-y-4">
              <Switch
                enabled={localSettings.exchangeRateMode === 'auto'}
                onChange={(enabled) => setLocalSettings(prev => ({ ...prev, exchangeRateMode: enabled ? 'auto' : 'manual' }))}
                label="Actualización Automática (BCV)"
                icon={Globe}
              />

              {localSettings.exchangeRateMode === 'manual' && (
                <div className="overflow-hidden animate-in slide-in-from-top-4 duration-300">
                  <div className="p-4 bg-slate-50 rounded-system-card border border-slate-200 mt-2">
                    <label className="matte-label block mb-2 px-1">Valor manual (Bs.)</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={localSettings.manualExchangeRate || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, manualExchangeRate: parseFloat(e.target.value) || 0 }))}
                        placeholder="0.00"
                        className="w-full bg-white border border-slate-200 rounded-system-card px-4 py-3 font-bold text-slate-900 focus:outline-none ring-brand/0 focus:ring-2 focus:ring-brand/20 transition-all text-lg"
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 font-bold">VES</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preferences Card */}
          <div className="bg-slate-50/50 rounded-system-card p-8 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-system-card">
                <Bell size={20} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Notificaciones</h3>
            </div>

            <Switch
              enabled={localSettings.notificationsEnabled}
              onChange={(enabled) => setLocalSettings(prev => ({ ...prev, notificationsEnabled: enabled }))}
              label="Alertas de Sistema y Stock"
              icon={Bell}
            />
          </div>
        </div>

        {/* Tools & Status Column */}
        <div className="space-y-8">
          {/* Real-time Status */}
          <div className="bg-[#121212] rounded-system-card p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <TrendingUp size={120} />
            </div>

            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-brand animate-pulse" />
                <span className="matte-label text-slate-400">Estado de divisas</span>
              </div>
              <button
                onClick={fetchAutomaticRate}
                className="p-2 rounded-system-card bg-white/5 hover:bg-brand/10 text-brand transition-all group-hover:rotate-180 duration-500 shadow-sm"
              >
                <RefreshCw size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="matte-label text-slate-400 mb-1">Tasa oficial (BCV)</p>
                <h4 className="text-3xl font-bold font-mono">
                  {systemSettings.automaticExchangeRate.toFixed(2)}
                  <span className="text-[10px] ml-1 text-slate-500">VES</span>
                </h4>
              </div>
              <div>
                <p className="matte-label text-slate-400 mb-1">Impacto sistema</p>
                <h4 className="text-3xl font-bold text-brand font-mono">
                  {currentRate.toFixed(2)}
                  <span className="text-[10px] ml-1 text-brand/50">VES</span>
                </h4>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-system-card border border-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-brand/20 rounded-system-card text-brand">
                    <RefreshCw size={12} className={localSettings.exchangeRateMode === 'auto' ? "animate-spin" : ""} />
                  </div>
                  <div>
                    <p className="matte-label text-slate-500">Sincronización</p>
                    <p className="text-slate-300 italic matte-label">
                      {localSettings.exchangeRateMode === 'auto' ? 'Activa y automatizada' : 'Modo manual'}
                    </p>
                  </div>
                </div>
                {localSettings.exchangeRateMode === 'auto' && (
                  <div className="text-right">
                    <p className="matte-label text-slate-500">Último fetch</p>
                    <p className="text-emerald-400 matte-label">
                      {getTimeAgo(systemSettings.lastUpdated)}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 p-3 bg-[#242424] rounded-system-card border border-white/5">
                <div className="p-1.5 bg-brand/10 rounded-system-card text-brand">
                  <Info size={12} />
                </div>
                <p className="text-[9px] text-slate-400 leading-tight matte-label">
                  La tasa automática actualiza el inventario en tiempo real para proteger el margen de ganancia.
                </p>
              </div>
            </div>
          </div>

          {/* Calculator Tool */}
          <div className="bg-slate-50 rounded-system-card p-8 border border-slate-200 shadow-sm relative overflow-hidden group">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-2.5 bg-slate-100 text-slate-600 rounded-system-card group-hover:bg-brand group-hover:text-white transition-all duration-500">
                <Calculator size={20} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Calculadora de Conversión</h3>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="matte-label text-slate-400">Dólares (USD)</label>
                  {calcUSD && <span className="text-slate-300 matte-label">Entrada</span>}
                </div>
                <div className="relative group">
                  <input
                    type="number"
                    value={calcUSD}
                    onChange={(e) => handleUsdChange(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-slate-50 border border-slate-200 rounded-system-card px-5 py-4 font-bold text-slate-900 focus:outline-none focus:bg-white ring-brand/0 focus:ring-2 focus:ring-brand/20 transition-all text-xl"
                  />
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 font-bold">$</div>
                </div>
              </div>

              <div className="flex justify-center -my-3 relative z-10">
                <div className="p-2 bg-white rounded-full border border-slate-200 shadow-sm text-brand">
                  <ArrowRightLeft size={16} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="matte-label text-slate-400">Bolívares (VES)</label>
                  {calcVES && <span className="text-slate-300 matte-label">Resultado</span>}
                </div>
                <div className="relative group">
                  <input
                    type="number"
                    value={calcVES}
                    onChange={(e) => handleVesChange(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-slate-50 border border-slate-200 rounded-system-card px-5 py-4 font-bold text-slate-900 focus:outline-none focus:bg-white ring-brand/0 focus:ring-2 focus:ring-brand/20 transition-all text-xl"
                  />
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 font-bold italic">Bs.</div>
                </div>
              </div>

              {localSettings.exchangeRateMode === 'manual' && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-system-card border border-amber-100 mt-2 animate-in fade-in zoom-in-95 duration-300">
                  <AlertCircle size={14} className="text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-[10px] font-bold text-amber-700/80 leading-relaxed">
                    Nota: La calculadora utiliza tu tasa manual de {currentRate.toFixed(2)} Bs.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
