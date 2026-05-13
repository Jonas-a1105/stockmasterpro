import React, { useState } from 'react';
import { 
  Wallet, 
  Lock, 
  Unlock, 
  DollarSign, 
  AlertCircle,
  ArrowRight,
  Clock,
  FileText
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { Button, Input, LoadingOverlay, Modal } from '@/components/shared';
import { CashMovementModal } from '../modals/CashMovementModal/CashMovementModal';
import { ZReportModal } from '../modals/ZReportModal/ZReportModal';
import styles from './CashControl.module.css';
import clsx from 'clsx';

export const CashControl: React.FC = () => {
  const { 
    activeSession, 
    openCashSession, 
    closeCashSession, 
    isCashLoading,
    systemSettings,
    openModal
  } = useStore();

  const [isOpeningModal, setIsOpeningModal] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [closingStep, setClosingStep] = useState<'summary' | 'breakdown'>('summary');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [declaredAmounts, setDeclaredAmounts] = useState<Record<string, string>>({});

  const bcvRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate || 1;

  const handleOpen = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return;
    
    const success = await openCashSession(numAmount, notes);
    if (success) {
      setIsOpeningModal(false);
      setAmount('');
      setNotes('');
    }
  };

  const handleClose = async () => {
    const cashAmount = parseFloat(amount) || 0;
    
    // We send the cash amount to the backend as "actualAmount"
    const result = await closeCashSession(cashAmount, notes);
    if (result) {
      setIsClosingModal(false);
      setClosingStep('summary');
      setAmount('');
      setNotes('');
      setDeclaredAmounts({});
      openModal('zReport', { session: result });
    }
  };

  const updateDeclaredAmount = (method: string, value: string) => {
    setDeclaredAmounts(prev => ({ ...prev, [method]: value }));
  };

  if (isCashLoading && !activeSession) {
    return (
      <div className={styles.cashCardLoading}>
        <div className={styles.pulse} />
      </div>
    );
  }

  return (
    <div className={styles.cashContainer}>
      {!activeSession ? (
        <div className={clsx(styles.cashCard, styles.cashClosed)}>
          <div className={styles.cashHeader}>
            <div className={styles.iconBox}>
              <Lock size={20} />
            </div>
            <div className={styles.cashInfo}>
              <span className={styles.statusLabel}>Caja Cerrada</span>
              <span className={styles.statusDesc}>Abre turno para cobrar</span>
            </div>
          </div>
          <Button 
            variant="primary" 
            fullWidth 
            onClick={() => {
              setAmount('');
              setNotes('');
              setIsOpeningModal(true);
            }}
            className={styles.openBtn}
          >
            Abrir Caja
          </Button>
        </div>
      ) : (
        <div className={clsx(styles.cashCard, styles.cashOpen)}>
          <div className={styles.cashHeader}>
            <div className={clsx(styles.iconBox, styles.iconBoxActive)}>
              <Unlock size={20} />
            </div>
            <div className={styles.cashInfo}>
              <div className={styles.statusRow}>
                <span className={styles.statusLabelActive}>Turno Activo</span>
                <span className={styles.sessionTime}>
                  <Clock size={12} />
                  {new Date(activeSession.openingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <span className={styles.expectedTitle}>Efectivo Estimado:</span>
              <span className={styles.expectedValue}>
                {formatPriceVES(activeSession.expectedAmount * bcvRate)}
              </span>
            </div>
          </div>
          <div className={styles.actionButtons}>
            <Button 
              variant="outline" 
              onClick={() => openModal('cashMovementForm')}
              className={styles.movementBtn}
            >
              Movimiento
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setAmount('');
                setClosingStep('summary');
                setIsClosingModal(true);
              }}
              className={styles.closeBtn}
            >
              Cerrar Turno
            </Button>
          </div>
        </div>
      )}

      {/* Movement Modal */}
      <CashMovementModal />
      {/* Z-Report Modal */}
      <ZReportModal />

      {/* Opening Modal */}
      <Modal 
        isOpen={isOpeningModal} 
        onClose={() => setIsOpeningModal(false)}
        maxWidth="max-w-md"
      >
        <Modal.Header 
          title="Apertura de Caja"
          subtitle="Ingresa el efectivo inicial disponible en gaveta"
          icon={Wallet}
          onClose={() => setIsOpeningModal(false)}
        />
        <Modal.Body className={styles.modalBody}>
          <Input
            label="Monto Inicial (USD)"
            placeholder="0.00"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            icon={DollarSign}
            autoFocus
          />
          <Input
            label="Notas de Apertura"
            placeholder="Ej. Cambio recibido del turno anterior"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            icon={FileText}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setIsOpeningModal(false)}>Cancelar</Button>
          <Button variant="primary" onClick={handleOpen} disabled={!amount}>Confirmar Apertura</Button>
        </Modal.Footer>
      </Modal>

      {/* Closing Modal */}
      <Modal
        isOpen={isClosingModal}
        onClose={() => setIsClosingModal(false)}
        maxWidth="max-w-xl"
      >
        <Modal.Header
          title={closingStep === 'summary' ? "Resumen de Turno" : "Validación de Métodos de Pago"}
          subtitle={closingStep === 'summary' ? "Revisa los totales esperados antes de cerrar" : "Ingresa el monto real contado para cada método"}
          icon={Lock}
          onClose={() => setIsClosingModal(false)}
        />
        <Modal.Body className={styles.modalBody}>
          {closingStep === 'summary' ? (
            <div className={styles.summaryContainer}>
              <div className={styles.summaryGrid}>
                <div className={styles.summaryBox}>
                  <h4 className={styles.summaryTitle}>Movimiento de Efectivo</h4>
                  <div className={styles.summaryList}>
                    <div className={styles.summaryItem}>
                      <span>Efectivo Inicial:</span>
                      <span>{formatPrice(activeSession?.initialAmount || 0)}</span>
                    </div>
                    <div className={styles.summaryItem}>
                      <span>Ventas en Efectivo:</span>
                      <span>{formatPrice(activeSession?.summaries?.totalSalesCash || 0)}</span>
                    </div>
                    <div className={styles.summaryItem}>
                      <span>Ingresos/Egresos:</span>
                      <span className={((activeSession?.summaries?.totalIncome || 0) - (activeSession?.summaries?.totalOutcome || 0)) >= 0 ? styles.textGreen : styles.textRed}>
                        {formatPrice((activeSession?.summaries?.totalIncome || 0) - (activeSession?.summaries?.totalOutcome || 0))}
                      </span>
                    </div>
                    <div className={styles.summaryItem}>
                      <span>Gastos:</span>
                      <span className={styles.textRed}>
                        -{formatPrice(activeSession?.summaries?.totalExpensesCash || 0)}
                      </span>
                    </div>
                    <div className={clsx(styles.summaryItem, styles.summaryTotal)}>
                      <span>Efectivo Esperado:</span>
                      <span className={styles.totalValue}>{formatPrice(activeSession?.expectedAmount || 0)}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.extraSummary}>
                  <h4 className={styles.summaryTitle}>Otros Métodos de Pago</h4>
                  <div className={styles.summaryList}>
                    {Object.entries(activeSession?.summaries?.methodBreakdown || {})
                      .filter(([method]) => method !== 'EFECTIVO')
                      .map(([method, total]) => (
                        <div key={method} className={styles.summaryItem}>
                          <span>{method}:</span>
                          <span>{formatPrice(total)}</span>
                        </div>
                      ))}
                    {Object.keys(activeSession?.summaries?.methodBreakdown || {}).length <= 1 && (
                      <div className={styles.emptyMethods}>No hubo otros pagos</div>
                    )}
                  </div>
                </div>
              </div>
              
              <div className={styles.infoBox}>
                <AlertCircle size={16} />
                <span>Al continuar deberás ingresar el conteo físico de cada método para detectar faltantes.</span>
              </div>
            </div>
          ) : (
            <div className={styles.breakdownContainer}>
              <div className={styles.breakdownGrid}>
                {/* Always show Cash (EFECTIVO) first */}
                <div className={styles.breakdownItem}>
                  <div className={styles.breakdownHeader}>
                    <span className={styles.methodName}>EFECTIVO (USD)</span>
                    <span className={styles.expectedSmall}>Esperado: {formatPrice(activeSession?.expectedAmount || 0)}</span>
                  </div>
                  <Input
                    placeholder="0.00"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    icon={DollarSign}
                    autoFocus
                  />
                  {amount && (
                    <div className={clsx(
                      styles.itemDiff,
                      (parseFloat(amount) - (activeSession?.expectedAmount || 0)) >= 0 ? styles.diffPositive : styles.diffNegative
                    )}>
                      Dif: {formatPrice(parseFloat(amount) - (activeSession?.expectedAmount || 0))}
                    </div>
                  )}
                </div>

                {/* Show other methods */}
                {Object.entries(activeSession?.summaries?.methodBreakdown || {})
                  .filter(([method]) => method !== 'EFECTIVO' && method !== 'CRÉDITO')
                  .map(([method, expected]) => (
                    <div key={method} className={styles.breakdownItem}>
                      <div className={styles.breakdownHeader}>
                        <span className={styles.methodName}>{method}</span>
                        <span className={styles.expectedSmall}>Esperado: {formatPrice(expected)}</span>
                      </div>
                      <Input
                        placeholder="0.00"
                        type="number"
                        value={declaredAmounts[method] || ''}
                        onChange={(e) => updateDeclaredAmount(method, e.target.value)}
                        icon={DollarSign}
                      />
                      {declaredAmounts[method] && (
                        <div className={clsx(
                          styles.itemDiff,
                          (parseFloat(declaredAmounts[method]) - expected) >= 0 ? styles.diffPositive : styles.diffNegative
                        )}>
                          Dif: {formatPrice(parseFloat(declaredAmounts[method]) - expected)}
                        </div>
                      )}
                    </div>
                  ))}
              </div>

              <div className={styles.notesSection}>
                <Input
                  label="Observaciones del Cierre"
                  placeholder="Ej. Diferencia por redondeo o billetes en mal estado"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  icon={FileText}
                />
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          {closingStep === 'summary' ? (
            <>
              <Button variant="ghost" onClick={() => setIsClosingModal(false)}>Atrás</Button>
              <Button variant="primary" onClick={() => setClosingStep('breakdown')}>Continuar al Arqueo</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setClosingStep('summary')}>Regresar</Button>
              <Button 
                variant="danger" 
                onClick={handleClose} 
                disabled={!amount}
              >
                Finalizar Turno
              </Button>
            </>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default CashControl;
