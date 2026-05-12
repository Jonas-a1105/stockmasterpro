import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, RefreshCw, AlertCircle, X, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button/Button';
import styles from './ScannerPanel.module.css';

interface ScannerPanelProps {
  onScan?: (code: string) => void;
  onClose?: () => void;
}

interface CameraDevice {
  id: string;
  label: string;
}

export const ScannerPanel = ({ onScan, onClose }: ScannerPanelProps) => {
  const { t } = useTranslation('common');
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [currentCameraId, setCurrentCameraId] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = 'inline-scanner-viewport';

  useEffect(() => {
    startScanner();
    return () => {
      stopScanner();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startScanner = async () => {
    try {
      const devices = await Html5Qrcode.getCameras();
      setCameras(devices as CameraDevice[]);

      if (devices && devices.length > 0) {
        const backCamera = (devices as CameraDevice[]).find(d =>
          /back|trasera|rear/i.test(d.label)
        );
        const selectedId = backCamera ? backCamera.id : (devices as CameraDevice[])[(devices as CameraDevice[]).length - 1].id;
        setCurrentCameraId(selectedId);

        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          selectedId,
          {
            fps: 10,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.777778
          },
          (decodedText) => {
            if (decodedText !== lastScanned) {
              if (navigator.vibrate) navigator.vibrate(50);
              onScan?.(decodedText);
              setLastScanned(decodedText);
              setTimeout(() => setLastScanned(null), 2000);
            }
          },
          () => { }
        );
      } else {
        setError(t('modals.product_form.scanner_error') || 'No se detectaron cámaras');
      }
    } catch (err) {
      console.error('Scanner init error:', err);
      setError('Error de cámara. Verifique los permisos.');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.error('Failed to stop scanner', err);
      }
      scannerRef.current = null;
    }
  };

  const switchCamera = async () => {
    if (cameras.length < 2) return;
    await stopScanner();
    const currentIndex = cameras.findIndex(c => c.id === currentCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    setCurrentCameraId(cameras[nextIndex].id);
    startScanner();
  };

  return (
    <div className={styles.scanner}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.indicatorDot} />
          <span className={styles.headerLabel}>Modo Escáner Activo</span>
        </div>
        <div className={styles.headerRight}>
          {cameras.length > 1 && (
            <button
              onClick={switchCamera}
              className={styles.iconButton}
              title="Cambiar Cámara"
            >
              <RefreshCw size={16} />
            </button>
          )}
          <button
            onClick={onClose}
            className={styles.iconButton}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className={styles.viewport}>
        <div id={containerId} className={styles.viewportVideo} />

        <div className={styles.overlay}>
          <div className={styles.scanFrame}>
            <div className={styles.scanLine} />
            <div className={`${styles.corner} ${styles.cornerTL}`} />
            <div className={`${styles.corner} ${styles.cornerTR}`} />
            <div className={`${styles.corner} ${styles.cornerBL}`} />
            <div className={`${styles.corner} ${styles.cornerBR}`} />
          </div>
        </div>

        {error && (
          <div className={styles.errorContainer}>
            <AlertCircle size={32} className={styles.errorIcon} />
            <p className={styles.errorText}>{error}</p>
            <Button variant="ghost" className={styles.retryButton} onClick={startScanner}>
              Reintentar
            </Button>
          </div>
        )}

        {lastScanned && (
          <div className={styles.scannedBadge}>
            <Check size={12} strokeWidth={3} />
            PROCESADO: {lastScanned}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScannerPanel;