import React, { useState, useEffect } from 'react';
import { X, Wifi, Smartphone, CheckCircle2, Loader2 } from 'lucide-react';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './AirDropModal.module.css';
import { formatPriceVES } from '@/utils/formatters';


interface AirDropModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: any[];
  total: number;
}

export const AirDropModal = ({ isOpen, onClose, cart, total }: AirDropModalProps) => {
  const [status, setStatus] = useState<'scanning' | 'found' | 'sending' | 'success'>('scanning');
  const [device, setDevice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStatus('scanning');
      setDevice(null);
      // Simulate finding a nearby device
      const timer = setTimeout(() => {
        setStatus('found');
        setDevice('Cliente - iPhone 14 Pro');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSend = () => {
    setStatus('sending');
    // Simulate sending data via WebRTC/Bluetooth
    setTimeout(() => {
      setStatus('success');
      setTimeout(() => {
        onClose();
      }, 2000);
    }, 2500);
  };

  return (
    <Portal>
      <div className="modal-overlay" onClick={onClose}>
        <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
          <div className={styles.header}>
            <h3>Venta Vía Aire (P2P Local)</h3>
            <button onClick={onClose} className={styles.closeBtn}>
              <X size={20} />
            </button>
          </div>

          <div className={styles.body}>
            <div className={styles.visualizer}>
              <div className={`${styles.pulseRing} ${status === 'scanning' || status === 'sending' ? styles.active : ''}`}>
                <Wifi size={48} className={styles.icon} />
              </div>
              
              {status === 'scanning' && (
                <p>Buscando dispositivos cercanos...</p>
              )}

              {status === 'found' && (
                <div className={styles.deviceFound}>
                  <Smartphone size={32} />
                  <span>{device}</span>
                  <p>Listo para transferir el recibo de <b>{formatPriceVES(total)}</b></p>
                  <button onClick={handleSend} className={styles.sendBtn}>
                    Transferir Ticket
                  </button>
                </div>
              )}

              {status === 'sending' && (
                <div className={styles.sending}>
                  <Loader2 size={32} className="animate-spin" />
                  <p>Transfiriendo ticket vía WebRTC/Bluetooth...</p>
                </div>
              )}

              {status === 'success' && (
                <div className={styles.success}>
                  <CheckCircle2 size={48} color="#10B981" />
                  <p>¡Ticket transferido exitosamente!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
};
