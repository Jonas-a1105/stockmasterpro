import React, { useEffect, useState } from 'react';
import { 
  Download, 
  X, 
  RefreshCw, 
  Zap, 
  Rocket, 
  CheckCircle, 
  AlertCircle,
  FileText,
  Clock
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { Button } from '../ui/Button.jsx';

export const UpdateModal = () => {
  const { updateState, downloadAndInstallUpdate, resetUpdateState } = useStore();
  const { status, manifest, progress, speed, downloaded, total, error } = updateState;

  // Don't show if idle or up-to-date
  if (status === 'idle' || status === 'up-to-date' || status === 'checking') return null;

  // Format bytes to readable size
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format speed (bytes/s to MB/s)
  const formatSpeed = (bytesPerSec) => {
    return (bytesPerSec / (1024 * 1024)).toFixed(2) + ' MB/s';
  };

  const isDownloading = status === 'downloading';
  const isAvailable = status === 'available';
  const isRelaunching = status === 'relaunching';
  const isError = status === 'error';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-100">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
        onClick={!isDownloading && !isRelaunching ? resetUpdateState : undefined}
      />

      {/* Modal Card */}
      <div
        className="relative bg-white rounded-system-card w-full max-w-lg shadow-[0_20px_50px_rgba(0,0,0,0.3)] overflow-hidden animate-in zoom-in-98 duration-100 border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Background Gradient */}
        <div className="relative h-32 bg-gradient-to-br from-indigo-600 via-blue-600 to-[#00c07f] p-8 flex items-end">
           <div className="absolute top-4 right-4">
            {!isDownloading && !isRelaunching && (
              <button 
                onClick={resetUpdateState}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X size={18} />
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-4 text-white">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg border border-white/30">
              {isAvailable && <Rocket className="animate-bounce" size={28} />}
              {isDownloading && <Download className="animate-pulse" size={28} />}
              {isRelaunching && <RefreshCw className="animate-spin" size={28} />}
              {isError && <AlertCircle size={28} />}
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                {isAvailable && "Nueva Versión Disponible"}
                {isDownloading && "Descargando Actualización"}
                {isRelaunching && "Reiniciando Sistema"}
                {isError && "Error de Actualización"}
              </h2>
              <p className="text-white/80 text-sm font-medium">
                {isAvailable && `Versión ${manifest?.version} lista para instalar`}
                {isDownloading && "Descargando paquetes de optimización"}
                {isRelaunching && "Casi listo para comenzar"}
                {isError && "Hubo un problema al procesar los archivos"}
              </p>
            </div>
          </div>
        </div>

        <div className="p-8">
          {/* Main Content Area */}
          <div className="space-y-6">
            
            {isAvailable && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-2 text-slate-800 font-bold text-sm uppercase tracking-wider mb-3">
                  <FileText size={16} className="text-[#00c07f]" />
                  Novedades de la versión
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 max-h-48 overflow-y-auto">
                  <div className="prose prose-sm text-slate-600 leading-relaxed font-medium">
                    {manifest?.body ? (
                      <div dangerouslySetInnerHTML={{ __html: manifest.body.replace(/\n/g, '<br/>') }} />
                    ) : (
                      <p>Esta actualización incluye mejoras de rendimiento y correcciones de errores generales para una mejor experiencia de usuario.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {(isDownloading || isRelaunching) && (
              <div className="space-y-5 animate-in fade-in duration-300">
                {/* Progress Stats */}
                <div className="flex justify-between items-end mb-1">
                  <div>
                    <span className="text-4xl font-black text-slate-900 leading-none">
                      {progress}%
                    </span>
                    <span className="text-slate-400 font-bold text-xs ml-2 uppercase tracking-widest">
                      Completado
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1.5 text-[#00c07f] font-bold text-sm">
                      <Zap size={14} fill="currentColor" />
                      {formatSpeed(speed)}
                    </div>
                    <div className="text-slate-400 text-[10px] font-bold uppercase tracking-tighter">
                      Velocidad de descarga
                    </div>
                  </div>
                </div>

                {/* Progress Bar Container */}
                <div className="relative h-4 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div 
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-[#00c07f] transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.15)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.15)_50%,rgba(255,255,255,0.15)_75%,transparent_75%,transparent)] bg-[length:1rem_1rem] animate-[progress-bar-stripes_1s_linear_infinite]" />
                  </div>
                </div>

                <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">
                  <div className="flex items-center gap-1">
                    <Clock size={12} />
                    {isRelaunching ? "Finalizando..." : "Descargando..."}
                  </div>
                  <div>
                    {formatBytes(downloaded)} / {formatBytes(total)}
                  </div>
                </div>
              </div>
            )}

            {isError && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-5 text-center">
                <AlertCircle size={40} className="text-red-500 mx-auto mb-3" />
                <h4 className="text-red-900 font-bold mb-1">Error Inesperado</h4>
                <p className="text-red-700 text-sm mb-4 leading-relaxed">
                  {error || "No se pudo completar la actualización. Por favor, verifica tu conexión a internet e inténtalo de nuevo."}
                </p>
                <Button 
                  variant="danger" 
                  onClick={resetUpdateState}
                  className="w-full"
                >
                  Cerrar e intentar luego
                </Button>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {isAvailable && (
            <div className="mt-8 flex gap-4">
              <Button
                variant="secondary"
                onClick={resetUpdateState}
                className="flex-1 py-4 text-sm font-bold h-auto bg-slate-50 border-slate-200"
              >
                Después
              </Button>
              <Button
                variant="primary"
                onClick={downloadAndInstallUpdate}
                className="flex-[2] py-4 text-sm font-bold h-auto bg-[#00c07f] hover:bg-[#00a86f] shadow-[0_10px_20px_rgba(0,192,127,0.2)]"
              >
                Actualizar Ahora
              </Button>
            </div>
          )}

          {isRelaunching && (
             <div className="mt-8 text-center bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-center gap-4 shadow-xl border border-white/10">
                <RefreshCw className="animate-spin text-[#00c07f]" size={24} />
                <div className="text-left">
                  <div className="font-bold">Reiniciando la aplicación</div>
                  <div className="text-xs text-slate-400">Todo el progreso se guardará automáticamente</div>
                </div>
             </div>
          )}
        </div>
        
        {/* Visual Footer Decor */}
        <div className="h-2 bg-slate-50 flex">
           <div className="h-full bg-blue-500 transition-all duration-300" style={{ flex: isDownloading ? progress : isRelaunching ? 100 : 0 }} />
           <div className="h-full bg-slate-200 grow" />
        </div>
      </div>
      
      <style>{`
        @keyframes progress-bar-stripes {
          from { background-position: 1rem 0; }
          to { background-position: 0 0; }
        }
      `}</style>
    </div>
  );
};
