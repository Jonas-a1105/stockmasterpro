import React, { useState } from 'react';
import { X, Clock, AlertTriangle, ArrowRight, Activity } from 'lucide-react';
import clsx from 'clsx';
import { Modal } from '@/components/ui/Modal/Modal';
import { useTimeMachineQuery } from '../../services/useInventoryAudit';
import styles from './TimeMachineModal.module.css';

interface TimeMachineModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TimeMachineModal = ({ isOpen, onClose }: TimeMachineModalProps) => {
  const [targetDate, setTargetDate] = useState('');
  const [isEnabled, setIsEnabled] = useState(false);

  const { data: historicalData, isLoading, isError, error } = useTimeMachineQuery(
    targetDate ? new Date(targetDate).toISOString() : '',
    isEnabled
  );

  const handleSimulate = () => {
    if (!targetDate) return;
    setIsEnabled(true);
  };

  const handleClose = () => {
    setTargetDate('');
    setIsEnabled(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      <Modal.Header title="Time Machine (Auditoría Forense)" onClose={handleClose} />
      <Modal.Body className={styles.body}>
        <div className={styles.description}>
          <Clock size={20} className={styles.icon} />
          <p>
            Viaja al pasado para ver exactamente cuánto stock había en un momento específico. 
            El sistema revierte los movimientos de inventario matemáticamente para reconstruir la foto del stock.
          </p>
        </div>

        <div className={styles.controls}>
          <div className={styles.inputGroup}>
            <label>Seleccionar Fecha y Hora Objetivo:</label>
            <input 
              type="datetime-local" 
              value={targetDate} 
              onChange={(e) => {
                setTargetDate(e.target.value);
                setIsEnabled(false);
              }}
              className={styles.dateInput}
            />
          </div>
          <button 
            className={styles.simulateBtn} 
            onClick={handleSimulate}
            disabled={!targetDate || isLoading}
          >
            {isLoading ? 'Reconstruyendo...' : 'Viajar al Pasado'}
          </button>
        </div>

        {isError && (
          <div className={styles.errorBox}>
            <AlertTriangle size={18} />
            <span>Error al reconstruir inventario: {(error as any)?.message}</span>
          </div>
        )}

        {historicalData && (
          <div className={styles.resultsContainer}>
            <div className={styles.resultsHeader}>
              <h3>Estado del Inventario el {new Date(targetDate).toLocaleString()}</h3>
            </div>
            
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className={styles.textRight}>Stock Histórico</th>
                    <th className={styles.textRight}>Stock Actual</th>
                    <th className={styles.textRight}>Delta (Movimientos)</th>
                  </tr>
                </thead>
                <tbody>
                  {historicalData.map((item: any) => (
                    <tr key={item.id} className={item.delta !== 0 ? styles.rowChanged : ''}>
                      <td className={styles.productCell}>
                        <span className={styles.sku}>{item.sku}</span>
                        <span className={styles.name}>{item.nombre}</span>
                      </td>
                      <td className={styles.textRight}>
                        <span className={styles.historicalValue}>{item.historicalStock}</span>
                      </td>
                      <td className={styles.textRight}>
                        <span className={styles.currentValue}>{item.currentStock}</span>
                      </td>
                      <td className={styles.textRight}>
                        <span className={clsx(
                          styles.delta,
                          item.delta > 0 ? styles.deltaPositive : item.delta < 0 ? styles.deltaNegative : styles.deltaZero
                        )}>
                          {item.delta > 0 ? '+' : ''}{item.delta}
                        </span>
                        {item.movementsReversed > 0 && (
                           <span className={styles.movesCount} title={`${item.movementsReversed} movimientos revertidos`}>
                             <Activity size={12} /> {item.movementsReversed}
                           </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};
