import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, DollarSign, CreditCard, Banknote, Smartphone, Receipt } from 'lucide-react';
import { Portal } from '@/components/shared/Portal/Portal';
import { useStore } from '@/store/useStore';
import './MixedPaymentModal.css';

interface PaymentPart {
  metodoPago: string;
  monto: number;
  referencia?: string;
  montoVES?: number;
  tasa?: number;
}

interface MixedPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  total: number;
  onConfirm: (payments: PaymentPart[]) => void;
}

const PAYMENT_METHODS = [
  { id: 'Efectivo USD', icon: DollarSign, label: 'Efectivo USD' },
  { id: 'Efectivo BS', icon: Banknote, label: 'Efectivo BS' },
  { id: 'Punto de Venta', icon: CreditCard, label: 'Punto de Venta' },
  { id: 'Pago Móvil', icon: Smartphone, label: 'Pago Móvil' },
  { id: 'Transferencia', icon: Receipt, label: 'Transferencia' },
  { id: 'Zelle', icon: DollarSign, label: 'Zelle' },
];

export const MixedPaymentModal: React.FC<MixedPaymentModalProps> = ({
  isOpen,
  onClose,
  total,
  onConfirm,
}) => {
  const { systemSettings } = useStore();
  const tasa = systemSettings?.automaticExchangeRate || systemSettings?.manualExchangeRate || 1;
  
  const [payments, setPayments] = useState<PaymentPart[]>([]);
  const [currentMethod, setCurrentMethod] = useState('Efectivo USD');
  const [currentAmount, setCurrentAmount] = useState<number>(0);
  const [currentReference, setCurrentReference] = useState('');

  const totalPaid = payments.reduce((sum, p) => sum + p.monto, 0);
  const remaining = Math.max(0, total - totalPaid);

  useEffect(() => {
    if (isOpen) {
      setCurrentAmount(remaining);
      setPayments([]);
    }
  }, [isOpen, total]);

  if (!isOpen) return null;

  const handleAddPayment = () => {
    if (currentAmount <= 0) return;

    const newPayment: PaymentPart = {
      metodoPago: currentMethod,
      monto: currentAmount,
      referencia: currentReference,
    };

    if (currentMethod === 'Efectivo BS' || currentMethod === 'Pago Móvil' || currentMethod === 'Punto de Venta') {
        newPayment.montoVES = currentAmount * tasa;
        newPayment.tasa = tasa;
    }

    setPayments([...payments, newPayment]);
    setCurrentAmount(Math.max(0, total - (totalPaid + currentAmount)));
    setCurrentReference('');
  };

  const removePayment = (index: number) => {
    setPayments(payments.filter((_, i) => i !== index));
  };

  const handleConfirm = () => {
    if (Math.abs(totalPaid - total) > 0.01) {
      alert('El total pagado debe coincidir con el total de la venta.');
      return;
    }
    onConfirm(payments);
  };

  return (
    <Portal>
      <div className="modal-overlay">
        <div className="mixed-payment-modal bento-grid">
          <div className="modal-header">
            <h2>
              <DollarSign className="icon-gold" />
              Pagos Mixtos
            </h2>
            <button onClick={onClose} className="close-btn">
              <X size={20} />
            </button>
          </div>

          <div className="modal-body">
            <div className="payment-summary-island">
              <div className="summary-item">
                <span>Total a Pagar</span>
                <span className="amount-total">${total.toFixed(2)}</span>
              </div>
              <div className="summary-item">
                <span>Total Pagado</span>
                <span className="amount-paid">${totalPaid.toFixed(2)}</span>
              </div>
              <div className="summary-item">
                <span>Restante</span>
                <span className={`amount-remaining ${remaining > 0 ? 'active' : ''}`}>
                  ${remaining.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="payment-entry-grid">
              <div className="method-selector">
                <label>Método de Pago</label>
                <div className="methods-list">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method.id}
                      className={`method-btn ${currentMethod === method.id ? 'active' : ''}`}
                      onClick={() => setCurrentMethod(method.id)}
                    >
                      <method.icon size={18} />
                      {method.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="amount-entry">
                <div className="input-group">
                  <label>Monto (USD)</label>
                  <input
                    type="number"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(Number(e.target.value))}
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>

                {currentMethod !== 'Efectivo USD' && currentMethod !== 'Efectivo BS' && (
                  <div className="input-group">
                    <label>Referencia / Nota</label>
                    <input
                      type="text"
                      value={currentReference}
                      onChange={(e) => setCurrentReference(e.target.value)}
                      placeholder="Ej. #1234"
                    />
                  </div>
                )}

                <button className="add-payment-btn" onClick={handleAddPayment}>
                  <Plus size={20} />
                  Agregar Pago
                </button>
              </div>
            </div>

            <div className="payments-table-island">
              <h3>Pagos Registrados</h3>
              <div className="payments-list">
                {payments.length === 0 ? (
                  <p className="empty-msg">No hay pagos agregados</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Método</th>
                        <th>Monto</th>
                        <th>Ref.</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p, i) => (
                        <tr key={i}>
                          <td>{p.metodoPago}</td>
                          <td className="font-mono">${p.monto.toFixed(2)}</td>
                          <td>{p.referencia || '-'}</td>
                          <td>
                            <button onClick={() => removePayment(i)} className="delete-payment">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button className="cancel-btn" onClick={onClose}>
              Cancelar
            </button>
            <button
              className="confirm-btn"
              disabled={Math.abs(totalPaid - total) > 0.01}
              onClick={handleConfirm}
            >
              Finalizar Venta (${totalPaid.toFixed(2)})
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
};
