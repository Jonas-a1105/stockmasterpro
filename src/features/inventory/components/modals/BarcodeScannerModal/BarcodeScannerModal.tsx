import React, { useState, useEffect, useRef } from 'react';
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

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (sku: string) => void;
}

export const BarcodeScannerModal = ({ isOpen, onClose, onScan }: BarcodeScannerModalProps) => {
  const { t } = useTranslation('common');
  const [status, setStatus] = useState<'scanning' | 'error' | 'success' | 'camera-busy' | 'permission-denied'>('scanning');
  const [isExpanded, setIsExpanded] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [currentCameraId, setCurrentCameraId] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = 'barcode-scanner-smart-pill';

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
      if (err instanceof Error && (err.name === 'NotAllowedError' || err.message?.includes('Permission'))) {
        setStatus('permission-denied');
      } else if (err instanceof Error && (err.name === 'NotReadableError' || err.message?.includes('readable'))) {
        setStatus('camera-busy');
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
        if (err instanceof Error && err.message?.includes('readable')) {
          setStatus('camera-busy');
        } else {
          setStatus('error');
        }
      }
    }, 300);
  };

  const toggleFlash = async () => {
    if (!scannerRef.current || !scannerRef.current.isScanning) return;

    try {
      const newState = !flashOn;
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: newState }]
      } as MediaTrackConstraintSet);
      setFlashOn(newState);
    } catch (err) {
      console.warn('Flash not supported on this device/browser');
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className={`${styles.backdrop} ${isExpanded ? styles.expandedBackdrop : ''}`}>
      <div className={`${styles.pillContainer} ${isExpanded ? styles.expandedPill : ''} animate-in slide-in-from-top-8 zoom-in-95 duration-500`}>

        <div className={`${styles.flexItemsCenterGap3} ${styles.pr2}`}>

          <div
            className={`${styles.lens} ${isExpanded ? styles.expandedLens : ''}`}
            onClick={() => setIsExpanded(true)}
          >
            <div
              id={containerId}
              className={`${styles.scannerViewport} ${cameraOn && status !== 'error' ? 'opacity-100 scale-100' : 'opacity-10 blur-sm grayscale scale-110'}`}
            />

            {isExpanded && (
              <button
                onClick={(e) => { e.stopPropagation(); setIsExpanded(false); }}
                className={styles.closeBtn}
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            )}

            {flashOn && status === 'scanning' && cameraOn && (
               <div className={styles.overlayYellow} />
            )}

            {cameraOn && status === 'scanning' && (
              <div className={`${styles.laser} ${styles.animateLaser}`} />
            )}

            {status === 'success' && (
              <div className={styles.overlayGreen}>
                <div className={styles.greenDot}>
                  <CheckCircle2 size={28} strokeWidth={3} />
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className={styles.overlayRed}>
                <AlertCircle className={styles.redIcon} size={24} />
              </div>
            )}

            {status === 'camera-busy' && (
              <div className={styles.overlayAmber}>
                <CameraOff className={styles.amberIcon} size={24} />
              </div>
            )}

            {status === 'permission-denied' && (
              <div className={styles.overlayAmber}>
                <CameraOff className={styles.amberIcon} size={24} />
              </div>
            )}

            {!cameraOn && status !== 'error' && status !== 'camera-busy' && status !== 'permission-denied' && (
              <div className={styles.overlayZinc}>
                <CameraOff className={styles.zincIcon} size={20} />
              </div>
            )}
          </div>

          {!isExpanded && (
            <div className={styles.scannerContent}>
              <div className={styles.scannerRow}>
                <span className={styles.scannerTitle}>
                  {status === 'error' ? 'Lente Bloqueado' : status === 'permission-denied' ? 'Acceso Denegado' : status === 'camera-busy' ? 'Cámara Ocupada' : !cameraOn ? 'Cámara Apagada' : 'Escáner Activo'}
                </span>
                <button
                  onClick={onClose}
                  className={styles.scannerBtn}
                >
                  <X size={14} strokeWidth={3} />
                </button>
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 transition-colors ${status === 'error' ? 'text-red-400' : (status === 'permission-denied' || status === 'camera-busy') ? 'text-amber-400' : !cameraOn ? 'text-zinc-500' : 'text-emerald-400'}`}>
                {status === 'error' ? 'Error de conexión' : status === 'permission-denied' ? 'Permiso denegado' : status === 'camera-busy' ? 'Cámara en uso' : !cameraOn ? 'En pausa' : 'Buscando código...'}
              </span>
            </div>
          )}

        </div>

        <div className={styles.dock}>

          <div className={styles.flexItemsCenterGap1}>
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

          <div className={styles.pr1}>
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

export default BarcodeScannerModal;