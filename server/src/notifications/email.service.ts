import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EmailService {
  constructor(private readonly prisma: PrismaService) {}

  async sendTicketEmail(to: string, saleData: any, businessConfig: any): Promise<{ success: boolean; message: string }> {
    const settings = await this.prisma.settings.findFirst();
    
    if (!settings?.smtpHost || !settings?.smtpUser || !settings?.smtpPass) {
      return { success: false, message: 'SMTP no configurado. Ve a Configuración → Notificaciones → Email SMTP.' };
    }

    try {
      // Dynamic import of nodemailer to avoid startup errors if not installed
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const nodemailer = require('nodemailer');

      const transporter = nodemailer.createTransporter({
        host: settings.smtpHost,
        port: settings.smtpPort ?? 587,
        secure: (settings.smtpPort ?? 587) === 465,
        auth: {
          user: settings.smtpUser,
          pass: settings.smtpPass,
        },
        tls: { rejectUnauthorized: false },
      });

      const itemsHtml = (saleData.items || [])
        .map(
          (item: any) => `
          <tr>
            <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;">${item.nombre || item.product?.nombre || '—'}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;">${item.cantidad}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;">$${Number(item.precioUnitario).toFixed(2)}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;">$${Number(item.subtotal).toFixed(2)}</td>
          </tr>`,
        )
        .join('');

      const businessName = businessConfig?.businessName || settings?.businessName || 'StockMasterPro';
      const ticketMessage = settings?.ticketMessage || '¡Gracias por su compra!';

      const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Comprobante de Venta #${saleData.id}</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#6366f1,#4f46e5);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:700;">${businessName}</h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px;">Comprobante de Venta #${saleData.id}</p>
        </td></tr>
        <!-- Date + Status -->
        <tr><td style="padding:24px 40px;border-bottom:1px solid #f1f5f9;">
          <table width="100%"><tr>
            <td><span style="font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.05em;">Fecha</span><br>
            <strong style="color:#1e293b;">${new Date(saleData.fecha || saleData.createdAt).toLocaleString('es-VE')}</strong></td>
            <td align="right"><span style="background:#dcfce7;color:#16a34a;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">✓ Completada</span></td>
          </tr></table>
        </td></tr>
        <!-- Items -->
        <tr><td style="padding:0 40px;">
          <table width="100%" style="border-collapse:collapse;margin-top:16px;">
            <thead><tr style="background:#f8fafc;">
              <th style="padding:10px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Producto</th>
              <th style="padding:10px 12px;text-align:center;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Cant.</th>
              <th style="padding:10px 12px;text-align:right;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Precio</th>
              <th style="padding:10px 12px;text-align:right;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Subtotal</th>
            </tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
        </td></tr>
        <!-- Total -->
        <tr><td style="padding:24px 40px;">
          <table width="100%" style="border-top:2px solid #f1f5f9;padding-top:16px;">
            <tr><td align="right">
              <p style="margin:4px 0;font-size:13px;color:#64748b;">Método de pago: <strong>${saleData.metodoPago || 'Efectivo'}</strong></p>
              <p style="margin:8px 0 0;font-size:22px;font-weight:700;color:#4f46e5;">Total: $${Number(saleData.total).toFixed(2)}</p>
            </td></tr>
          </table>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f8fafc;padding:24px 40px;text-align:center;border-top:1px solid #e2e8f0;">
          <p style="margin:0;color:#64748b;font-size:14px;">${ticketMessage}</p>
          <p style="margin:8px 0 0;color:#94a3b8;font-size:12px;">${settings?.ticketFooter || 'www.stockmasterpro.com'}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

      await transporter.sendMail({
        from: `"${businessName}" <${settings.smtpFrom || settings.smtpUser}>`,
        to,
        subject: `Comprobante de Compra #${saleData.id} — ${businessName}`,
        html,
      });

      return { success: true, message: `Comprobante enviado a ${to}` };
    } catch (err) {
      console.error('❌ Error enviando email:', err.message);
      return { success: false, message: `Error SMTP: ${err.message}` };
    }
  }

  async testSmtp(): Promise<{ success: boolean; message: string }> {
    const settings = await this.prisma.settings.findFirst();
    if (!settings?.smtpHost || !settings?.smtpUser || !settings?.smtpPass) {
      return { success: false, message: 'Configure Host, Usuario y Contraseña SMTP primero.' };
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransporter({
        host: settings.smtpHost,
        port: settings.smtpPort ?? 587,
        secure: (settings.smtpPort ?? 587) === 465,
        auth: { user: settings.smtpUser, pass: settings.smtpPass },
        tls: { rejectUnauthorized: false },
      });
      await transporter.verify();
      return { success: true, message: '✅ Conexión SMTP exitosa' };
    } catch (err) {
      return { success: false, message: `❌ ${err.message}` };
    }
  }
}
