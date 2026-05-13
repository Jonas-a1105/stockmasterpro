import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InventoryAuditService {
  constructor(private prisma: PrismaService) {}

  async startAudit(data: { usuario: string; notas?: string; blindAudit?: boolean }) {
    const openAudit = await this.prisma.inventory_audits.findFirst({
      where: { estado: 'EN_PROGRESO' },
    });

    if (openAudit) {
      return openAudit;
    }

    return this.prisma.inventory_audits.create({
      data: {
        usuario: data.usuario,
        notas: data.notas,
        blindAudit: !!data.blindAudit,
        estado: 'EN_PROGRESO',
      },
    });
  }

  async getActiveAudit() {
    return this.prisma.inventory_audits.findFirst({
      where: { estado: 'EN_PROGRESO' },
      include: {
        items: {
          include: { product: true },
        },
      },
    });
  }

  async addItem(
    auditId: number,
    data: { productId: number; stockFisico: number },
  ) {
    const product = await this.prisma.products.findUnique({
      where: { id: data.productId },
    });
    if (!product) throw new NotFoundException('Producto no encontrado.');

    const stockEsperado = product.stock;
    const discrepancia = data.stockFisico - stockEsperado;

    return this.prisma.inventory_audit_items.upsert({
      where: {
        auditId_productId: {
          auditId,
          productId: data.productId,
        },
      },
      update: {
        stockFisico: data.stockFisico,
        discrepancia,
      },
      create: {
        auditId,
        productId: data.productId,
        stockEsperado,
        stockFisico: data.stockFisico,
        discrepancia,
      },
    });
  }

  async finishAudit(id: number) {
    const audit = await this.prisma.inventory_audits.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!audit || audit.estado !== 'EN_PROGRESO') {
      throw new BadRequestException('La auditoría no está activa.');
    }

    await this.prisma.$transaction(async (tx) => {
      for (const item of audit.items) {
        if (item.discrepancia !== 0) {
          await tx.products.update({
            where: { id: item.productId },
            data: {
              stock: {
                increment: item.discrepancia,
              },
            },
          });

          await tx.product_movements.create({
            data: {
              productId: item.productId,
              tipo: item.discrepancia > 0 ? 'ENTRADA' : 'SALIDA',
              cantidad: Math.abs(item.discrepancia),
              motivo: `Ajuste por Auditoría #${audit.id}`,
              fecha: new Date().toISOString(),
              usuario: audit.usuario,
            },
          });
        }
      }

      await tx.inventory_audits.update({
        where: { id },
        data: {
          estado: 'COMPLETADA',
          fechaFin: new Date(),
        },
      });
    });

    return { message: 'Auditoría completada y stock ajustado.' };
  }

  async listAudits() {
    return this.prisma.inventory_audits.findMany({
      orderBy: { fechaInicio: 'desc' },
      take: 20,
    });
  }

  async getAuditDetail(id: number) {
    const audit = await this.prisma.inventory_audits.findUnique({
      where: { id },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!audit) throw new NotFoundException('Auditoría no encontrada.');
    return audit;
  }
}
