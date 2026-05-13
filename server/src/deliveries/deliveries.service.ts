import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DeliveriesService {
  constructor(private prisma: PrismaService) {}

  async findAll(status?: string) {
    return this.prisma.deliveries.findMany({
      where: status ? { status } : undefined,
      include: {
        sale: {
          include: {
            client: { select: { id: true, nombre: true, telefono: true, direccion: true } },
          },
        },
        driver: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const delivery = await this.prisma.deliveries.findUnique({
      where: { id },
      include: {
        sale: {
          include: {
            sale_items: {
              include: { product: { select: { id: true, nombre: true, sku: true } } },
            },
            client: true,
          },
        },
        driver: true,
      },
    });
    if (!delivery) throw new NotFoundException('Despacho no encontrado');
    return delivery;
  }

  async create(dto: {
    saleId: number;
    deliveryAddress?: string;
    deliveryCost?: number;
    estimatedTime?: string;
    notes?: string;
    driverId?: number;
  }) {
    const sale = await this.prisma.sales.findUnique({ where: { id: dto.saleId } });
    if (!sale) throw new NotFoundException('Venta no encontrada');

    const existing = await this.prisma.deliveries.findUnique({ where: { saleId: dto.saleId } });
    if (existing) throw new BadRequestException('Esta venta ya tiene un despacho asignado');

    return this.prisma.deliveries.create({
      data: {
        saleId: dto.saleId,
        driverId: dto.driverId,
        deliveryAddress: dto.deliveryAddress,
        deliveryCost: dto.deliveryCost ?? 0,
        estimatedTime: dto.estimatedTime ? new Date(dto.estimatedTime) : null,
        notes: dto.notes,
        status: 'PENDIENTE',
      },
      include: { driver: true, sale: { include: { client: true } } },
    });
  }

  async updateStatus(id: number, status: string, driverId?: number) {
    const delivery = await this.prisma.deliveries.findUnique({ where: { id } });
    if (!delivery) throw new NotFoundException('Despacho no encontrado');

    const validStatuses = ['PENDIENTE', 'PREPARANDO', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'];
    if (!validStatuses.includes(status)) {
      throw new BadRequestException(`Estado inválido. Válidos: ${validStatuses.join(', ')}`);
    }

    const data: any = { status };
    if (driverId) data.driverId = driverId;
    if (status === 'ENTREGADO') data.deliveryTime = new Date();

    return this.prisma.deliveries.update({ where: { id }, data, include: { driver: true } });
  }

  // --- Drivers ---
  async getDrivers(status?: string) {
    return this.prisma.drivers.findMany({
      where: status ? { status } : undefined,
      include: { _count: { select: { deliveries: true } } },
    });
  }

  async createDriver(dto: { name: string; phone?: string; vehiclePlate?: string }) {
    return this.prisma.drivers.create({ data: dto });
  }

  async updateDriver(id: number, dto: { name?: string; phone?: string; vehiclePlate?: string; status?: string }) {
    const driver = await this.prisma.drivers.findUnique({ where: { id } });
    if (!driver) throw new NotFoundException('Repartidor no encontrado');
    return this.prisma.drivers.update({ where: { id }, data: dto });
  }

  async getStats() {
    const [total, pendiente, enCamino, entregado] = await Promise.all([
      this.prisma.deliveries.count(),
      this.prisma.deliveries.count({ where: { status: 'PENDIENTE' } }),
      this.prisma.deliveries.count({ where: { status: 'EN_CAMINO' } }),
      this.prisma.deliveries.count({ where: { status: 'ENTREGADO' } }),
    ]);
    return { total, pendiente, enCamino, entregado };
  }
}
