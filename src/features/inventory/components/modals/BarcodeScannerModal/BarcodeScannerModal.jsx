import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { 
  X, 
  Camera, 
  CameraOff, 
  RefreshCcw, 
  AlertCircle, 
  Zap, 
  ScanLine,
  ArrowRightLeft,
  CheckCircle2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import styles from './BarcodeScannerModal.module.css';

/**
 * Modern "Smart Pill" Barcode Scanner Modal.
 * Redesigned to follow a premium Dynamic Island aesthetic.
 */
export const BarcodeScannerModal = ({ isOpen, onClose, onScan }) => {
  const { t } = useTranslation('common');
  const [status, setStatus] = useState('scanning'); // 'scanning', 'error'
  const [isExpanded, setIsExpanded] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [cameras, setCameras] = useState([]);
  const [currentCameraId, setCurrentCameraId] = useState(null);
  
  const scannerRef = useRef(null);
  const containerId = 'barcode-scanner-smart-pill';

  // Lifecycle Management
  useEffect(() => {
    if (isOpen) {
      setStatus('scanning');
      setFlashOn(false);
      setCameraOn(true);
      startScanner();
    } else {
      stopScanner();
    }
    return () => stopScanner();
  }, [isOpen]);

  const startScanner = async () => {
    try {
      const devices = await Html5Qrcode.getCameras();
      setCameras(devices);

      if (devices && devices.length > 0) {
        // Prefer back camera
        const backCamera = devices.find(d =>
          /back|trasera|rear/i.test(d.label)
        );
        const selectedId = backCamera ? backCamera.id : devices[devices.length - 1].id;
        setCurrentCameraId(selectedId);

        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          selectedId,
          {
            fps: 15,
            qrbox: { width: 150, height: 150 },
            aspectRatio: 1.0
          },
          (decodedText) => {
            if (navigator.vibrate) navigator.vibrate(100);
            onScan(decodedText);
            setStatus('success');
            setTimeout(() => setStatus('scanning'), 1500);
          },
          () => {}
        );
        setStatus('scanning');
      } else {
        setStatus('error');
      }
    } catch (err) {
      console.error('Scanner init error:', err);
      if (err.name === 'NotAllowedError' || err.message?.includes('Permission')) {
        setStatus('permission-denied');
      } else {
        setStatus('error');
      }
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      if (scannerRef.current.isScanning) {
        try {
          await scannerRef.current.stop();
        } catch (err) {
          console.error('Failed to stop scanner', err);
        }
      }
      scannerRef.current = null;
    }
  };

  const toggleCamera = async () => {
    if (cameraOn) {
      await stopScanner();
      setCameraOn(false);
    } else {
      setCameraOn(true);
      startScanner();
    }
  };

  const switchCamera = async () => {
    if (cameras.length < 2) return;
    await stopScanner();
    const currentIndex = cameras.findIndex(c => c.id === currentCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextId = cameras[nextIndex].id;
    setCurrentCameraId(nextId);

    setTimeout(async () => {
      try {
        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;
        await html5QrCode.start(
          nextId,
          { fps: 15, qrbox: { width: 150, height: 150 }, aspectRatio: 1.0 },
          (decodedText) => {
            if (navigator.vibrate) navigator.vibrate(100);
            onScan(decodedText);
            setStatus('success');
            setTimeout(() => setStatus('scanning'), 1500);
          },
          () => {}
        );
      } catch (err) {
        setStatus('error');
      }
    }, 300);
  };

  const toggleFlash = async () => {
    if (!scannerRef.current || !scannerRef.current.isScanning) return;
    
    try {
      const newState = !flashOn;
      // Note: torch support depends on browser/hardware
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: newState }]
      });
      setFlashOn(newState);
    } catch (err) {
      console.warn('Flash not supported on this device/browser');
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className={`${styles.backdrop} ${isExpanded ? styles.expandedBackdrop : ''}`}>
      <div className={`${styles.pillContainer} ${isExpanded ? styles.expandedPill : ''} animate-in slide-in-from-top-8 zoom-in-95 duration-500`}>
        
        {/* FILA SUPERIOR: Cámara e Información */}
        <div className="flex items-center gap-3 pr-2">
          
          {/* Lente Circular / Expandible */}
          <div 
            className={`${styles.lens} ${isExpanded ? styles.expandedLens : ''}`}
            onClick={() => setIsExpanded(true)}
          >
            <div 
              id={containerId}
              className={`${styles.scannerViewport} ${cameraOn && status !== 'error' ? 'opacity-100 scale-100' : 'opacity-10 blur-sm grayscale scale-110'}`}
            />
            
            {/* Botón de cierre para modo expandido */}
            {isExpanded && (
              <button 
                onClick={(e) => { e.stopPropagation(); setIsExpanded(false); }}
                className="absolute top-4 right-4 z-50 w-10 h-10 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/20"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            )}

            {/* Overlay de Flash simulado */}
            {flashOn && status === 'scanning' && cameraOn && (
               <div className="absolute inset-0 bg-yellow-400/10 mix-blend-overlay pointer-events-none" />
            )}

            {/* Láser de Escaneo */}
            {cameraOn && status === 'scanning' && (
              <div className={`${styles.laser} ${styles.animateLaser}`} />
            )}

            {/* Estado de Error en el lente */}
            {/* Estado de Éxito en el lente */}
            {status === 'success' && (
              <div className="absolute inset-0 flex items-center justify-center bg-emerald-500/20 backdrop-blur-[2px] animate-in fade-in zoom-in duration-300">
                <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-emerald-500/40">
                  <CheckCircle2 size={28} strokeWidth={3} />
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="absolute inset-0 flex items-center justify-center bg-red-500/10">
                <AlertCircle className="text-red-500 animate-pulse" size={24} />
              </div>
            )}

            {status === 'permission-denied' && (
              <div className="absolute inset-0 flex items-center justify-center bg-amber-500/10">
                <CameraOff className="text-amber-500 animate-pulse" size={24} />
              </div>
            )}

            {!cameraOn && status !== 'error' && (
              <div className="absolute inset-0 flex items-center justify-center">
                <CameraOff className="text-zinc-600" size={20} />
              </div>
            )}
          </div>

          {/* Textos de Estado - Ocultos en expansión para dejar protagonismo a la cámara */}
          {!isExpanded && (
            <div className="flex-1 flex flex-col justify-center animate-in fade-in duration-300">
              <div className="flex justify-between items-start">
                <span className="text-white font-bold text-[15px] tracking-wide">
                  {status === 'error' ? 'Lente Bloqueado' : status === 'permission-denied' ? 'Acceso Denegado' : !cameraOn ? 'Cámara Apagada' : 'Escáner Activo'}
                </span>
                <button 
                  onClick={onClose} 
                  className="w-7 h-7 bg-white/10 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/20 transition-colors"
                >
                  <X size={14} strokeWidth={3} />
                </button>
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 transition-colors ${status === 'error' ? 'text-red-400' : status === 'permission-denied' ? 'text-amber-400' : !cameraOn ? 'text-zinc-500' : 'text-emerald-400'}`}>
                {status === 'error' ? 'Error de conexión' : status === 'permission-denied' ? 'Permiso denegado' : !cameraOn ? 'En pausa' : 'Buscando código...'}
              </span>
            </div>
          )}

        </div>

        {/* FILA INFERIOR: Dock de Botones */}
        <div className={styles.dock}>
          
          {/* Botones de Control (Izquierda) */}
          <div className="flex items-center gap-1">
            <button 
              onClick={toggleFlash} 
              disabled={!cameraOn || status === 'error'}
              className={`${styles.controlBtn} ${flashOn ? 'bg-yellow-400/20 text-yellow-400' : 'bg-transparent text-white/60 hover:bg-white/10 hover:text-white'}`}
            >
              <Zap size={18} className={flashOn ? "fill-yellow-400" : ""} />
            </button>
            
            <button 
              onClick={switchCamera}
              disabled={!cameraOn || status === 'error' || cameras.length < 2}
              className={`${styles.controlBtn} bg-transparent text-white/60 hover:bg-white/10 hover:text-white`}
              title="Cambiar Cámara"
            >
              <ArrowRightLeft size={18} />
            </button>
            
            <button 
              onClick={toggleCamera} 
              disabled={status === 'error'}
              className={`${styles.controlBtn} ${!cameraOn ? 'bg-white/10 text-white' : 'bg-transparent text-white/60 hover:bg-white/10 hover:text-white'}`}
            >
              {cameraOn ? <Camera size={18} /> : <CameraOff size={18} />}
            </button>
          </div>

          {/* Botón Principal (Derecha) */}
          <div className="pr-1">
            {status === 'error' ? (
              <button 
                onClick={() => { setStatus('scanning'); startScanner(); }} 
                className={styles.retryBtn}
              >
                <RefreshCcw size={14} strokeWidth={2.5} />
                {t('modals.product_form.scanner_retry') || 'Reintentar'}
              </button>
            ) : (
              <button 
                onClick={() => setStatus('error')} 
                disabled={!cameraOn}
                className={`${styles.scanBtn} ${cameraOn ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-zinc-800 text-zinc-500'}`}
              >
                <ScanLine size={16} strokeWidth={2.5} />
                {t('modals.product_form.scanner_detecting') || 'Escanear'}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>,
    document.body
  );
};
