import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BatchesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.product_batches.findMany({
      include: {
        product: {
          select: {
            id: true,
            nombre: true,
            sku: true,
            image: true,
          }
        },
      },
      orderBy: {
        expirationDate: 'asc',
      },
    });
  }

  async findByProduct(productId: number) {
    return this.prisma.product_batches.findMany({
      where: { productId },
      orderBy: {
        expirationDate: 'asc',
      },
    });
  }

  async findOne(id: number) {
    const batch = await this.prisma.product_batches.findUnique({
      where: { id },
      include: {
        product: true,
      },
    });
    if (!batch) throw new NotFoundException('Lote no encontrado');
    return batch;
  }

  async create(data: { productId: number; batchNumber: string; expirationDate?: Date; stock: number }) {
    return this.prisma.product_batches.create({
      data,
    });
  }

  async update(id: number, data: { batchNumber?: string; expirationDate?: Date; stock?: number }) {
    return this.prisma.product_batches.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    return this.prisma.product_batches.delete({
      where: { id },
    });
  }

  async getExpiringSoon(days: number = 30) {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() + days);

    return this.prisma.product_batches.findMany({
      where: {
        expirationDate: {
          not: null,
          lte: threshold,
          gte: new Date(), // Only future expirations
        },
        stock: {
          gt: 0, // Only batches with stock
        }
      },
      include: {
        product: {
          select: {
            id: true,
            nombre: true,
            sku: true,
          }
        },
      },
      orderBy: {
        expirationDate: 'asc',
      },
    });
  }
}
