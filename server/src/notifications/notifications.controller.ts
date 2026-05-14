import { Controller, Post, Body, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { EmailService } from './email.service';

@ApiTags('Notificaciones')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
  ) {}

  @Post('test')
  @ApiOperation({ summary: 'Probar conexión con bot de Telegram' })
  async testTelegram() {
    return this.notificationsService.testConnection();
  }

  @Post('test-email')
  @ApiOperation({ summary: 'Probar conexión SMTP de Email' })
  async testSmtp() {
    return this.emailService.testSmtp();
  }

  @Post('send-ticket')
  @ApiOperation({ summary: 'Enviar comprobante de venta por email' })
  async sendTicket(
    @Body('to') to: string,
    @Body('sale') sale: any,
    @Body('businessConfig') businessConfig: any,
  ) {
    return this.emailService.sendTicketEmail(to, sale, businessConfig);
  }
}
