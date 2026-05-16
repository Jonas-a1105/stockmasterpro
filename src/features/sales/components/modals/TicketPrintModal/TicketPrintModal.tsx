import React, { useRef, useState } from 'react';
import { X, Printer, MessageCircle, Mail, CheckCircle2, Loader2 } from 'lucide-react';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './TicketPrintModal.module.css';


interface SaleItem {
  id: number;
  nombre?: string;
  product?: { nombre: string };
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

interface SalePayment {
  method: string;
  amount: number;
}

interface Sale {
  id: number;
  fecha: string;
  total: number;
  totalVES?: number;
  metodoPago?: string;
  cliente?: string;
  clienteId?: number;
  clienteTelefono?: string;
  clienteEmail?: string;
  vendedor?: string;
  descuento?: number;
  items: SaleItem[];
  payments?: SalePayment[];
}

interface Settings {
  businessName?: string;
  businessId?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  ticketMessage?: string;
  ticketFooter?: string;
  showLogoOnTicket?: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
  settings?: Settings;
}

export const TicketPrintModal: React.FC<Props> = ({ isOpen, onClose, sale, settings }) => {
  const [emailInput, setEmailInput] = useState('');
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [emailMsg, setEmailMsg] = useState('');
  const ticketRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !sale) return null;

  const bName = settings?.businessName || 'StockMasterPro';
  const bId = settings?.businessId || '';
  const bAddress = settings?.businessAddress || '';
  const bPhone = settings?.businessPhone || '';
  const ticketMsg = settings?.ticketMessage || '¡Gracias por su compra!';
  const ticketFooter = settings?.ticketFooter || 'www.stockmasterpro.com';

  const formattedDate = new Date(sale.fecha).toLocaleString('es-VE', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const whatsappText = encodeURIComponent(
    `*Comprobante de Compra - ${bName}*\n` +
    `📋 Ticket #${sale.id}\n` +
    `📅 ${formattedDate}\n\n` +
    sale.items.map(i => `• ${i.nombre || i.product?.nombre || '—'} x${i.cantidad} — $${Number(i.subtotal).toFixed(2)}`).join('\n') +
    `\n\n*Total: $${Number(sale.total).toFixed(2)}*\n` +
    `${sale.totalVES ? `Bs. ${Number(sale.totalVES).toFixed(2)}\n` : ''}` +
    `\n${ticketMsg}`
  );

  const clientPhone = sale.clienteTelefono?.replace(/\D/g, '') || '';
  const whatsappUrl = `https://wa.me/${clientPhone ? `58${clientPhone.slice(-10)}` : ''}?text=${whatsappText}`;

  const handlePrint = () => {
    const printContent = ticketRef.current?.innerHTML || '';
    const w = window.open('', '_blank', 'width=400,height=700');
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html><html><head>
      <meta charset="utf-8"><title>Ticket #${sale.id}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Courier New', monospace; font-size: 12px; width: 80mm; color: #000; }
        .ticket { padding: 8px; }
        .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
        .header h1 { font-size: 16px; font-weight: bold; margin-bottom: 4px; }
        .header p { font-size: 11px; margin: 2px 0; }
        .info { margin-bottom: 8px; font-size: 11px; }
        .info-row { display: flex; justify-content: space-between; margin: 2px 0; }
        .divider { border-top: 1px dashed #000; margin: 6px 0; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th { text-align: left; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 0; }
        td { padding: 3px 0; vertical-align: top; }
        .text-right { text-align: right; }
        .totals { margin-top: 6px; }
        .total-row { display: flex; justify-content: space-between; font-size: 11px; margin: 2px 0; }
        .total-final { font-size: 14px; font-weight: bold; margin-top: 4px; }
        .footer { text-align: center; margin-top: 10px; font-size: 10px; border-top: 1px dashed #000; padding-top: 8px; }
        @media print { body { margin: 0; } }
      </style>
      </head><body>
      <div class="ticket">
        <div class="header">
          <h1>${bName}</h1>
          ${bId ? `<p>${bId}</p>` : ''}
          ${bAddress ? `<p>${bAddress}</p>` : ''}
          ${bPhone ? `<p>Tel: ${bPhone}</p>` : ''}
        </div>
        <div class="info">
          <div class="info-row"><span><strong>Ticket:</strong> #${sale.id}</span><span>${formattedDate}</span></div>
          ${sale.vendedor ? `<div class="info-row"><span>Vendedor:</span><span>${sale.vendedor}</span></div>` : ''}
          ${sale.cliente ? `<div class="info-row"><span>Cliente:</span><span>${sale.cliente}</span></div>` : ''}
        </div>
        <div class="divider"></div>
        <table>
          <thead><tr>
            <th>Descripción</th><th class="text-right">Cant</th><th class="text-right">P.U</th><th class="text-right">Total</th>
          </tr></thead>
          <tbody>
            ${sale.items.map(i => `<tr>
              <td>${i.nombre || i.product?.nombre || '—'}</td>
              <td class="text-right">${i.cantidad}</td>
              <td class="text-right">$${Number(i.precioUnitario).toFixed(2)}</td>
              <td class="text-right">$${Number(i.subtotal).toFixed(2)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
        <div class="divider"></div>
        <div class="totals">
          ${sale.descuento ? `<div class="total-row"><span>Descuento:</span><span>-$${Number(sale.descuento).toFixed(2)}</span></div>` : ''}
          <div class="total-row total-final"><span>TOTAL USD:</span><span>$${Number(sale.total).toFixed(2)}</span></div>
          ${sale.totalVES ? `<div class="total-row"><span>TOTAL Bs:</span><span>Bs. ${Number(sale.totalVES).toFixed(2)}</span></div>` : ''}
        </div>
        ${sale.payments?.length ? `
        <div class="divider"></div>
        <div>
          ${sale.payments.map(p => `<div class="total-row"><span>${p.method}:</span><span>$${Number(p.amount).toFixed(2)}</span></div>`).join('')}
        </div>` : ''}
        <div class="footer">
          <p>${ticketMsg}</p>
          <p style="margin-top:4px;">${ticketFooter}</p>
        </div>
      </div>
      </body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); }, 300);
  };

  const handleSendEmail = async () => {
    if (!emailInput || !emailInput.includes('@')) return;
    setEmailStatus('sending');
    try {
      const res = await fetch('/api/notifications/send-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: emailInput, sale, businessConfig: settings }),
      });
      const data = await res.json();
      if (data.success) { setEmailStatus('sent'); setEmailMsg(data.message); }
      else { setEmailStatus('error'); setEmailMsg(data.message); }
    } catch {
      setEmailStatus('error');
      setEmailMsg('Error de conexión con el servidor');
    }
  };

  return (
    <Portal>
      <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
        <div className={styles.modal}>
          {/* Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <Printer size={20} />
              <h2>Comprobante de Venta</h2>
            </div>
            <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
          </div>

          {/* Ticket Preview */}
          <div className={styles.body}>
            <div className={styles.ticketContainer}>
              <div className={styles.ticket} ref={ticketRef}>
                {/* Business Header */}
                <div className={styles.ticketHeader}>
                  <h3>{bName}</h3>
                  {bId && <p>{bId}</p>}
                  {bAddress && <p>{bAddress}</p>}
                  {bPhone && <p>Tel: {bPhone}</p>}
                </div>

                <div className={styles.ticketDivider} />

                {/* Ticket Info */}
                <div className={styles.ticketInfo}>
                  <div className={styles.ticketRow}><span>Ticket #</span><strong>#{sale.id}</strong></div>
                  <div className={styles.ticketRow}><span>Fecha</span><span>{formattedDate}</span></div>
                  {sale.vendedor && <div className={styles.ticketRow}><span>Vendedor</span><span>{sale.vendedor}</span></div>}
                  {sale.cliente && <div className={styles.ticketRow}><span>Cliente</span><span>{sale.cliente}</span></div>}
                </div>

                <div className={styles.ticketDivider} />

                {/* Items */}
                <div className={styles.itemsTable}>
                  <div className={styles.itemsHeader}>
                    <span>Producto</span><span>Cant</span><span>P.U</span><span>Total</span>
                  </div>
                  {sale.items.map((item, i) => (
                    <div key={i} className={styles.itemRow}>
                      <span>{item.nombre || item.product?.nombre || '—'}</span>
                      <span>{item.cantidad}</span>
                      <span>${Number(item.precioUnitario).toFixed(2)}</span>
                      <span>${Number(item.subtotal).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className={styles.ticketDivider} />

                {/* Totals */}
                <div className={styles.totals}>
                  {sale.descuento ? (
                    <div className={styles.totalRow}><span>Descuento</span><span className={styles.discount}>-${Number(sale.descuento).toFixed(2)}</span></div>
                  ) : null}
                  <div className={`${styles.totalRow} ${styles.totalMain}`}>
                    <span>TOTAL USD</span><strong>${Number(sale.total).toFixed(2)}</strong>
                  </div>
                  {sale.totalVES && (
                    <div className={styles.totalRow}><span>TOTAL Bs.</span><span>Bs. {Number(sale.totalVES).toFixed(2)}</span></div>
                  )}
                </div>

                {/* Payments breakdown */}
                {sale.payments && sale.payments.length > 0 && (
                  <>
                    <div className={styles.ticketDivider} />
                    <div className={styles.paymentsSection}>
                      <p className={styles.payTitle}>Métodos de Pago</p>
                      {sale.payments.map((p, i) => (
                        <div key={i} className={styles.payRow}>
                          <span>{p.method}</span><span>${Number(p.amount).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className={styles.ticketDivider} />
                <div className={styles.ticketFooter}>
                  <p>{ticketMsg}</p>
                  <p className={styles.footerUrl}>{ticketFooter}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className={styles.actions}>
            {/* WhatsApp */}
            <a
              className={styles.btnWhatsapp}
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} /> WhatsApp
            </a>

            {/* Email */}
            <div className={styles.emailSection}>
              {!showEmailInput ? (
                <button className={styles.btnEmail} onClick={() => { setShowEmailInput(true); setEmailInput(sale.clienteEmail || ''); }}>
                  <Mail size={16} /> Enviar por Email
                </button>
              ) : (
                <div className={styles.emailForm}>
                  <input
                    className={styles.emailInput}
                    type="email"
                    value={emailInput}
                    onChange={e => { setEmailInput(e.target.value); setEmailStatus('idle'); }}
                    placeholder="correo@ejemplo.com"
                    autoFocus
                  />
                  <button className={styles.btnSend} onClick={handleSendEmail} disabled={emailStatus === 'sending'}>
                    {emailStatus === 'sending' ? <Loader2 size={14} className={styles.spin} /> :
                     emailStatus === 'sent' ? <CheckCircle2 size={14} /> : <Mail size={14} />}
                    {emailStatus === 'sending' ? 'Enviando...' : emailStatus === 'sent' ? '¡Enviado!' : 'Enviar'}
                  </button>
                </div>
              )}
              {emailMsg && (
                <p className={`${styles.emailMsg} ${emailStatus === 'sent' ? styles.sent : styles.err}`}>
                  {emailMsg}
                </p>
              )}
            </div>

            {/* Print */}
            <button className={styles.btnPrint} onClick={handlePrint}>
              <Printer size={16} /> Imprimir / PDF
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
};
