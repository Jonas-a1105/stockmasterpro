import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly http: HttpService,
    private readonly prisma: PrismaService,
  ) {}

  private async getTelegramConfig(): Promise<{ token: string; chatId: string } | null> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings?.telegramBotToken || !settings?.telegramChatId) return null;
    return { token: settings.telegramBotToken, chatId: settings.telegramChatId };
  }

  async sendTelegram(message: string): Promise<boolean> {
    const config = await this.getTelegramConfig();
    if (!config) {
      this.logger.warn('Telegram no configurado — omitiendo alerta.');
      return false;
    }

    try {
      const url = `https://api.telegram.org/bot${config.token}/sendMessage`;
      await firstValueFrom(
        this.http.post(url, {
          chat_id: config.chatId,
          text: message,
          parse_mode: 'HTML',
        }),
      );
      this.logger.log(`✅ Alerta Telegram enviada: ${message.slice(0, 60)}...`);
      return true;
    } catch (error) {
      this.logger.error('❌ Error enviando alerta Telegram:', error.message);
      return false;
    }
  }

  async testConnection(): Promise<{ ok: boolean; botName?: string; error?: string }> {
    const config = await this.getTelegramConfig();
    if (!config) return { ok: false, error: 'Token o ChatID no configurados' };

    try {
      const url = `https://api.telegram.org/bot${config.token}/getMe`;
      const response = await firstValueFrom(this.http.get(url));
      const botName = response.data?.result?.username;
      await this.sendTelegram(`🟢 <b>StockMasterPro</b>\nConexión verificada correctamente.\nBot: @${botName}`);
      return { ok: true, botName };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  async alertSaleAnomaly(saleId: number, amount: number, dailyAvg: number): Promise<void> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings?.alertOnSaleAnomaly) return;

    const ratio = dailyAvg > 0 ? (amount / dailyAvg).toFixed(1) : '∞';
    await this.sendTelegram(
      `⚠️ <b>Venta Anómala Detectada</b>\n` +
      `Venta #${saleId} por <b>$${amount.toFixed(2)}</b>\n` +
      `Representa <b>${ratio}x</b> el promedio diario ($${dailyAvg.toFixed(2)})\n` +
      `📅 ${new Date().toLocaleString('es-VE')}`,
    );
  }

  async alertLowStock(productName: string, stock: number, reorderPoint: number): Promise<void> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings?.alertOnLowStock) return;

    await this.sendTelegram(
      `📦 <b>Stock Bajo — Reorden Urgente</b>\n` +
      `Producto: <b>${productName}</b>\n` +
      `Stock actual: <b>${stock}</b> unidades\n` +
      `Punto de reorden: ${reorderPoint} unidades\n` +
      `📅 ${new Date().toLocaleString('es-VE')}`,
    );
  }

  async alertCashClose(total: number, cashierId: number): Promise<void> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings?.alertOnCashClose) return;

    await this.sendTelegram(
      `🏦 <b>Cierre de Caja Realizado</b>\n` +
      `Total recaudado: <b>$${total.toFixed(2)}</b>\n` +
      `Cajero ID: #${cashierId}\n` +
      `📅 ${new Date().toLocaleString('es-VE')}`,
    );
  }
}
