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
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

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
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return;

    const result = await closeCashSession(numAmount, notes);
    if (result) {
      setIsClosingModal(false);
      setAmount('');
      setNotes('');
      openModal('zReport', { session: result });
    }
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
            onClick={() => setIsOpeningModal(true)}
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
              Registrar Gasto
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setAmount('');
                setIsClosingModal(true);
              }}
              className={styles.closeBtn}
            >
              Cerrar Caja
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
        maxWidth="max-w-lg"
      >
        <Modal.Header
          title="Cierre de Caja / Arqueo"
          subtitle="Cuenta el efectivo físico en gaveta y regístralo"
          icon={Lock}
          onClose={() => setIsClosingModal(false)}
        />
        <Modal.Body className={styles.modalBody}>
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
                  <span>Ingresos Extra:</span>
                  <span className={styles.textGreen}>
                    +{formatPrice(activeSession?.summaries?.totalIncome || 0)}
                  </span>
                </div>
                <div className={styles.summaryItem}>
                  <span>Egresos / Movs:</span>
                  <span className={styles.textRed}>
                    -{formatPrice(activeSession?.summaries?.totalOutcome || 0)}
                  </span>
                </div>
                <div className={styles.summaryItem}>
                  <span>Gastos Operativos:</span>
                  <span className={styles.textRed}>
                    -{formatPrice(activeSession?.summaries?.totalExpensesCash || 0)}
                  </span>
                </div>
                <div className={clsx(styles.summaryItem, styles.summaryTotal)}>
                  <span>Monto Esperado:</span>
                  <span>{formatPrice(activeSession?.expectedAmount || 0)}</span>
                </div>
              </div>
            </div>

            <div className={styles.extraSummary}>
              <h4 className={styles.summaryTitle}>Actividad Financiera</h4>
              <div className={styles.summaryList}>
                <div className={styles.summaryItem}>
                  <span>Créditos Otorgados:</span>
                  <span className={styles.textRed}>-{formatPrice(activeSession?.summaries?.totalCreditSales || 0)}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span>Abonos Recibidos:</span>
                  <span className={styles.textGreen}>+{formatPrice(activeSession?.summaries?.totalAbonosClients || 0)}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span>Compras Crédito:</span>
                  <span className={styles.textRed}>-{formatPrice(activeSession?.summaries?.totalCreditPurchases || 0)}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span>Pagos Proveedores:</span>
                  <span className={styles.textGreen}>+{formatPrice(activeSession?.summaries?.totalPagosSuppliers || 0)}</span>
                </div>
                <div className={clsx(styles.summaryItem, styles.summaryTotal)}>
                  <span>Total No-Efectivo:</span>
                  <span>{formatPrice((activeSession?.summaries?.totalAbonosClients || 0) + (activeSession?.summaries?.totalPagosSuppliers || 0) - (activeSession?.summaries?.totalCreditSales || 0) - (activeSession?.summaries?.totalCreditPurchases || 0))}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className={styles.closingInputs}>
            <Input
              label="Efectivo Real Contado (USD)"
              placeholder="0.00"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              icon={DollarSign}
              autoFocus
            />
            
            <Input
              label="Notas de Cierre"
              placeholder="Ej. Diferencia por redondeo"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              icon={FileText}
            />
          </div>

          {amount && (
            <div className={clsx(
              styles.diffBox,
              (parseFloat(amount) - (activeSession?.expectedAmount || 0)) >= 0 ? styles.diffPositive : styles.diffNegative
            )}>
              <AlertCircle size={16} />
              <span>
                Diferencia: {formatPrice((parseFloat(amount) || 0) - (activeSession?.expectedAmount || 0))}
              </span>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setIsClosingModal(false)}>Atrás</Button>
          <Button variant="danger" onClick={handleClose} disabled={!amount}>Finalizar Turno</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};
