import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Decimal } from 'decimal.js';
import { MovementsService } from '../movements/movements.service';

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly common: CommonService,
    private readonly movements: MovementsService,
  ) {}

  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    metodoPago?: string;
  }) {
    const { page = 1, limit = 50, search, metodoPago } = params;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { id: isNaN(Number(search)) ? undefined : Number(search) },
        { client: { nombre: { contains: search } } },
      ];
    }
    if (metodoPago) {
      where.metodoPago = metodoPago;
    }

    const [total, rows] = await Promise.all([
      this.prisma.sales.count({ where }),
      this.prisma.sales.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: {
          client: true,
          sale_items: {
            include: {
              product: true,
            },
          },
        },
      }),
    ]);

    return {
      data: rows,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async create(dto: CreateSaleDto, userId?: number) {
    const fecha = new Date().toISOString().split('T')[0];

    // Buscar sesión de caja activa para este usuario
    let activeCashSession = null;
    if (userId) {
      activeCashSession = await this.prisma.cashSession.findFirst({
        where: {
          userId,
          status: 'OPEN',
        },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Validar stock
      for (const item of dto.cart) {
        const product = await tx.products.findUnique({
          where: { id: item.id },
        });
        if (!product)
          throw new NotFoundException(`Producto #${item.id} no encontrado`);
        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Stock insuficiente para ${product.nombre}. Disponible: ${product.stock}`,
          );
        }
      }

      // 2. Crear la venta
      const sale = await tx.sales.create({
        data: {
          fecha,
          clientId: dto.clientId,
          total: dto.total,
          metodoPago: dto.metodoPago,
          status: dto.status || 'COMPLETADO',
          nota: dto.nota || '',
          vendedorId: userId,
          cashSessionId: activeCashSession?.id,
        },
      });

      // 2.5 Registrar pagos
      if (dto.payments && dto.payments.length > 0) {
        for (const payment of dto.payments) {
          await tx.sale_payments.create({
            data: {
              saleId: sale.id,
              metodoPago: payment.metodoPago,
              monto: payment.monto,
              montoVES: payment.montoVES,
              tasa: payment.tasa,
              referencia: payment.referencia,
            },
          });
        }
      } else {
        // Fallback para pagos simples (retrocompatibilidad)
        await tx.sale_payments.create({
          data: {
            saleId: sale.id,
            metodoPago: dto.metodoPago,
            monto: dto.total,
            montoVES: dto.isBcv
              ? new Decimal(dto.total).mul(dto.tasaCambio || 1).toNumber()
              : null,
            tasa: dto.tasaCambio || 1,
            referencia: dto.referencia,
          },
        });
      }

      // 3. Procesar ítems
      for (const item of dto.cart) {
        const subtotal = new Decimal(item.quantity).mul(item.precio).toNumber();

        await tx.sale_items.create({
          data: {
            saleId: sale.id,
            productId: item.id,
            cantidad: item.quantity,
            precioUnitario: item.precio,
            subtotal,
          },
        });

        const product = await tx.products.update({
          where: { id: item.id },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        let nuevoEstado = 'DISPONIBLE';
        if (product.stock === 0) nuevoEstado = 'AGOTADO';
        else if (product.stock <= (product.puntoReorden || 5))
          nuevoEstado = 'BAJO_STOCK';

        await tx.products.update({
          where: { id: item.id },
          data: { estado: nuevoEstado },
        });

        await this.movements.create(
          {
            productId: item.id,
            tipo: 'SALIDA',
            cantidad: item.quantity,
            motivo: `Venta #${sale.id}`,
            referenciaId: String(sale.id),
          },
          tx,
        );
      }

      if (dto.clientId) {
        const client = await tx.clients.findUnique({
          where: { id: dto.clientId },
        });
        if (!client) throw new NotFoundException('Cliente no encontrado');

        const currentSaldo = client.saldo || 0;
        let creditAmount = 0;

        // Calculamos cuánto de esta venta es a CRÉDITO
        if (dto.payments && dto.payments.length > 0) {
          const creditPayment = dto.payments.find(
            (p) => p.metodoPago === 'CRÉDITO',
          );
          if (creditPayment) {
            creditAmount = creditPayment.monto;
          }
        } else if (dto.metodoPago === 'CRÉDITO') {
          creditAmount = dto.total;
        }

        const newSaldo = new Decimal(currentSaldo)
          .plus(creditAmount)
          .toNumber();

        // Calculate due date if it's a credit sale
        let fechaVencimiento = null;
        if (creditAmount > 0) {
          const diasCredito = client.diasCredito || 0;
          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + diasCredito);
          fechaVencimiento = dueDate.toISOString().split('T')[0];
        }

        // VALIDACIÓN: Límite de crédito
        const limit = client.limiteCredito || 0;
        if (creditAmount > 0 && limit > 0) {
          if (newSaldo > limit) {
            throw new BadRequestException(
              `Límite de crédito excedido. Disponible: ${limit - currentSaldo}`,
            );
          }
        }

        await tx.client_transactions.create({
          data: {
            clientId: dto.clientId,
            fecha,
            descripcion: `Factura #${sale.id}`,
            monto: creditAmount > 0 ? creditAmount : dto.total,
            tipo: creditAmount > 0 ? 'VENTA_CREDITO' : 'VENTA',
            saldoResultante: newSaldo,
            fechaVencimiento,
          },
        });

        // Update client balance and stats
        await tx.clients.update({
          where: { id: dto.clientId },
          data: {
            totalCompras: { increment: dto.total },
            ultimaCompra: fecha,
            saldo: newSaldo,
          },
        });
      }

      await this.common.logAudit(
        null,
        'VENTA',
        'TRANSACCION',
        {
          saleId: sale.id,
          total: dto.total,
        },
        tx,
      );
      return tx.sales.findUnique({
        where: { id: sale.id },
        include: {
          client: true,
          sale_items: {
            include: {
              product: true,
            },
          },
        },
      });
    });
  }

  async getHistory() {
    return this.prisma.sales.findMany({
      orderBy: { id: 'desc' },
      take: 100,
      include: { client: true },
    });
  }
}
