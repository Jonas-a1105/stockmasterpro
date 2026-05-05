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

  async create(dto: CreateSaleDto) {
    const fecha = new Date().toISOString().split('T')[0];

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
        },
      });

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
        else if (product.stock <= product.stockMin) nuevoEstado = 'BAJO_STOCK';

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
        await tx.client_transactions.create({
          data: {
            clientId: dto.clientId,
            fecha,
            descripcion: `Factura #${sale.id}`,
            monto: dto.total,
            tipo: 'VENTA',
            saldoResultante: 0, // This could be updated if needed
          },
        });

        // Update client balance if payment method is CREDIT
        const clientUpdateData: any = {
          totalCompras: { increment: dto.total },
          ultimaCompra: fecha,
        };

        if (dto.metodoPago === 'CRÉDITO') {
          clientUpdateData.saldo = { increment: dto.total };
        }

        await tx.clients.update({
          where: { id: dto.clientId },
          data: clientUpdateData,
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
