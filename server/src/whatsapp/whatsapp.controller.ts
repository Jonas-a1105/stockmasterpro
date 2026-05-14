import { Controller, Get, Post, Body, Query, Res, HttpStatus } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import type { Response } from 'express';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get('webhook')
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    const result = this.whatsappService.verifyWebhook(mode, token, challenge);
    if (result) {
      return res.status(HttpStatus.OK).send(result);
    }
    return res.sendStatus(HttpStatus.FORBIDDEN);
  }

  @Post('webhook')
  async handleIncomingMessage(@Body() body: any, @Res() res: Response) {
    const result = await this.whatsappService.processIncomingMessage(body);
    if (result === 'EVENT_RECEIVED') {
      return res.status(HttpStatus.OK).send('EVENT_RECEIVED');
    }
    return res.sendStatus(HttpStatus.NOT_FOUND);
  }

  // Helper endpoint to simulate a webhook call for testing purposes
  @Post('simulate')
  async simulateIncoming(@Body() body: { from: string; text: string }, @Res() res: Response) {
    const fakeMetaPayload = {
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: '123456789' },
                messages: [
                  {
                    from: body.from,
                    text: { body: body.text },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    await this.whatsappService.processIncomingMessage(fakeMetaPayload);
    return res.status(HttpStatus.OK).json({ success: true, message: 'Simulated WhatsApp message processed' });
  }
}
