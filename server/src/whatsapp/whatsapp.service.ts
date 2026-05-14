import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Method to verify webhook setup with Meta/WhatsApp API
   */
  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    // In a real app, verify against settings.whatsappVerifyToken
    if (mode === 'subscribe' && token) {
      this.logger.log('Webhook verified successfully.');
      return challenge;
    }
    return null;
  }

  /**
   * Process incoming messages from Meta WhatsApp webhook
   * We simulate NLP or simple parsing to create an order
   */
  async processIncomingMessage(body: any) {
    if (body.object) {
      if (
        body.entry &&
        body.entry[0].changes &&
        body.entry[0].changes[0] &&
        body.entry[0].changes[0].value.messages &&
        body.entry[0].changes[0].value.messages[0]
      ) {
        const phoneNumberId =
          body.entry[0].changes[0].value.metadata.phone_number_id;
        const from = body.entry[0].changes[0].value.messages[0].from; // sender phone number
        const msgBody = body.entry[0].changes[0].value.messages[0].text.body;

        this.logger.log(`Received message from ${from}: ${msgBody}`);

        await this.handleOrderIntent(from, msgBody);
      }
      return 'EVENT_RECEIVED';
    } else {
      return null;
    }
  }

  /**
   * Simple regex or logic to extract products from a message
   * e.g., "Quiero 2 harina pan y 1 coca cola"
   */
  private async handleOrderIntent(from: string, message: string) {
    try {
      // Find a matching client based on phone number
      let client = await this.prisma.clients.findFirst({
        where: { telefono: { contains: from } },
      });

      // If client doesn't exist, create a generic one or use default
      if (!client) {
        client = await this.prisma.clients.create({
          data: {
            nombre: `Cliente WhatsApp (${from})`,
            telefono: from,
            rif: `V-${from}`,
          },
        });
      }

      // Very rudimentary parsing for simulation: 
      // Look for any word and try to match a product.
      // E.g., "harina", "arroz"
      const products = await this.prisma.products.findMany({
        where: { estado: 'ACTIVO' },
      });

      const matchedItems = [];
      let total = 0;

      for (const product of products) {
        const productNameNormalized = product.nombre.toLowerCase();
        const msgNormalized = message.toLowerCase();
        
        if (msgNormalized.includes(productNameNormalized) || productNameNormalized.includes(msgNormalized.split(' ')[0])) {
          matchedItems.push({
            productId: product.id,
            cantidad: 1, // Assume 1 for simplicity in simulation
            precioUnitario: product.precio,
            subtotal: product.precio * 1,
          });
          total += product.precio * 1;
        }
      }

      if (matchedItems.length > 0) {
        // Create pending sale
        const sale = await this.prisma.sales.create({
          data: {
            total: total,
            status: 'PENDIENTE',
            origen: 'WHATSAPP',
            clientId: client.id,
            nota: `Pedido de WhatsApp: ${message}`,
            fecha: new Date().toISOString(),
            sale_items: {
              create: matchedItems,
            },
          },
        });

        this.logger.log(`Created Pending Sale ID: ${sale.id} from WhatsApp Order`);
        // Here we could trigger a socket event to update the POS UI instantly
      } else {
        this.logger.warn(`Could not extract products from WhatsApp message: ${message}`);
      }
    } catch (error) {
      this.logger.error('Error handling WhatsApp order intent', error);
    }
  }
}
