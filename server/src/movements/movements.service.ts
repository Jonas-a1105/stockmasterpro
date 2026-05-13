import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MovementsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.product_movements.findMany({
      orderBy: { id: 'desc' },
      take: 150,
      include: {
        product: {
          select: {
            nombre: true,
            sku: true,
          },
        },
      },
    });
  }

  async findByProduct(productId: number) {
    return this.prisma.product_movements.findMany({
      where: { productId },
      orderBy: { id: 'desc' },
      take: 50,
      include: {
        product: {
          select: { nombre: true, sku: true },
        },
      },
    });
  }

  async findLatest(limit = 100) {
    return this.prisma.product_movements.findMany({
      orderBy: { id: 'desc' },
      take: limit,
      include: {
        product: {
          select: { nombre: true, sku: true, image: true, categoria: true },
        },
      },
    });
  }

  async create(
    data: {
      productId: number;
      batchId?: number;
      tipo: string;
      cantidad: number;
      motivo: string;
      referenciaId?: string;
    },
    tx?: any, // Cliente de transacción opcional
  ) {
    const client = tx || this.prisma;
    return client.product_movements.create({
      data: {
        productId: data.productId,
        batchId: data.batchId || null,
        tipo: data.tipo,
        cantidad: data.cantidad,
        motivo: data.motivo,
        referenciaId: data.referenciaId || null,
        fecha: new Date().toISOString(),
      },
    });
  }
}
