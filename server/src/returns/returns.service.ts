import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import Decimal from 'decimal.js';

@Injectable()
export class ReturnsService {
  constructor(private prisma: PrismaService) {}

  async createCreditNote(dto: CreateCreditNoteDto, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch sale
      const sale = await tx.sales.findUnique({
        where: { id: dto.saleId },
        include: { sale_items: true, client: true },
      });

      if (!sale) {
        throw new NotFoundException('Venta no encontrada');
      }
      
      if (sale.status !== 'COMPLETADA') {
        throw new BadRequestException('Solo se pueden devolver ventas completadas');
      }

      // Fetch active cash session for user
      let activeCashSession = null;
      if (userId) {
        activeCashSession = await tx.cashSession.findFirst({
          where: {
            userId,
            status: 'OPEN',
          },
        });
      }

      // Fetch existing credit notes for this sale to track previously returned quantities
      const existingCreditNotes = await tx.credit_notes.findMany({
        where: { saleId: sale.id },
        include: { items: true },
      });

      const returnedQuantities: Record<number, number> = {};
      for (const cn of existingCreditNotes) {
        for (const item of cn.items) {
          returnedQuantities[item.productId] = (returnedQuantities[item.productId] || 0) + item.cantidad;
        }
      }

      // 2. Validate items and calculate total refund
      let totalRefund = new Decimal(0);
      const itemsToRefund = [];

      for (const reqItem of dto.items) {
        const saleItem = sale.sale_items.find((i) => i.productId === reqItem.productId);
        if (!saleItem) {
          throw new BadRequestException(`El producto ID ${reqItem.productId} no pertenece a esta venta`);
        }

        const previouslyReturned = returnedQuantities[reqItem.productId] || 0;
        const totalWithCurrent = previouslyReturned + reqItem.quantity;

        if (totalWithCurrent > saleItem.cantidad) {
          throw new BadRequestException(
            `No se pueden devolver más unidades de las vendidas para el producto ID ${reqItem.productId}. ` +
            `Vendidas: ${saleItem.cantidad}, Ya devueltas: ${previouslyReturned}, Solicitadas: ${reqItem.quantity}`
          );
        }

        const unitPrice = new Decimal(saleItem.precioUnitario);
        const subtotal = unitPrice.mul(reqItem.quantity);
        totalRefund = totalRefund.plus(subtotal);

        itemsToRefund.push({
          productId: reqItem.productId,
          quantity: reqItem.quantity,
          unitPrice: saleItem.precioUnitario,
          subtotal: subtotal.toNumber(),
        });
      }

      // 3. Create Credit Note
      const creditNote = await tx.credit_notes.create({
        data: {
          saleId: sale.id,
          clientId: sale.clientId,
          total: totalRefund.toNumber(),
          motivo: dto.reason || 'Devolución de productos',
          cashSessionId: activeCashSession?.id || null,
          branchId: sale.branchId || null,
          items: {
            create: itemsToRefund.map((i) => ({
              productId: i.productId,
              cantidad: i.quantity,
              precioUnitario: i.unitPrice,
              subtotal: i.subtotal,
            })),
          },
        },
      });

      // 4. Restore stock and log movements
      for (const item of itemsToRefund) {
        await tx.products.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
          },
        });

        await tx.product_movements.create({
          data: {
            productId: item.productId,
            tipo: 'ENTRADA',
            cantidad: item.quantity,
            motivo: `Devolución s/ Nota Crédito #${creditNote.id}`,
            referenciaId: creditNote.id.toString(),
            usuario: userId.toString(),
            fecha: new Date().toISOString(),
          },
        });
      }

      // 5. Update client balance (Saldo a favor) and record transaction
      if (sale.clientId) {
        const client = await tx.clients.findUnique({
          where: { id: sale.clientId },
        });
        if (client) {
          const currentBalance = new Decimal(client.saldo || 0);
          const newBalance = currentBalance.minus(totalRefund);

          await tx.client_transactions.create({
            data: {
              clientId: sale.clientId,
              fecha: new Date().toISOString(),
              descripcion: `Nota de Crédito #${creditNote.id}`,
              monto: totalRefund.toNumber(),
              tipo: 'NOTA_CREDITO',
              saldoResultante: newBalance.toNumber(),
              cashSessionId: activeCashSession?.id || null,
            },
          });

          await tx.clients.update({
            where: { id: sale.clientId },
            data: {
              saldo: newBalance.toNumber(),
            },
          });
        }
      }

      return creditNote;
    });
  }

  async getCreditNotes() {
    return this.prisma.credit_notes.findMany({
      include: {
        client: true,
        sale: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
