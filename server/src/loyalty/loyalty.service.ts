import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  private async getConfig() {
    const settings = await this.prisma.settings.findFirst();
    return {
      pointsPerDollar: settings?.loyaltyPointsPerDollar ?? 1,
      pointValue: settings?.loyaltyPointValue ?? 0.01,
    };
  }

  async getBalance(clientId: number) {
    const client = await this.prisma.clients.findUnique({
      where: { id: clientId },
      select: { id: true, nombre: true, loyaltyPoints: true, loyaltyTotal: true },
    });
    if (!client) throw new NotFoundException('Cliente no encontrado');

    const config = await this.getConfig();
    return {
      clientId,
      nombre: client.nombre,
      points: client.loyaltyPoints,
      totalSpent: client.loyaltyTotal,
      equivalentUSD: parseFloat((client.loyaltyPoints * config.pointValue).toFixed(2)),
      pointValue: config.pointValue,
      pointsPerDollar: config.pointsPerDollar,
    };
  }

  async getHistory(clientId: number) {
    const client = await this.prisma.clients.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Cliente no encontrado');

    const transactions = await this.prisma.loyalty_transactions.findMany({
      where: { clientId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return transactions;
  }

  async earnPoints(clientId: number, saleTotal: number, saleId?: number) {
    const config = await this.getConfig();
    const pointsEarned = Math.floor(saleTotal * config.pointsPerDollar);
    if (pointsEarned <= 0) return { pointsEarned: 0 };

    await this.prisma.$transaction(async (tx) => {
      await tx.clients.update({
        where: { id: clientId },
        data: {
          loyaltyPoints: { increment: pointsEarned },
          loyaltyTotal: { increment: saleTotal },
        },
      });

      await tx.loyalty_transactions.create({
        data: {
          clientId,
          saleId: saleId ?? null,
          type: 'EARNED',
          points: pointsEarned,
          description: `Puntos ganados por compra de $${saleTotal.toFixed(2)}`,
        },
      });
    });

    return { pointsEarned };
  }

  async redeemPoints(clientId: number, points: number) {
    if (points <= 0) throw new BadRequestException('Cantidad de puntos inválida');

    const client = await this.prisma.clients.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Cliente no encontrado');
    if (client.loyaltyPoints < points) {
      throw new BadRequestException(
        `Puntos insuficientes. Disponible: ${client.loyaltyPoints}, Solicitado: ${points}`,
      );
    }

    const config = await this.getConfig();
    const discountAmount = parseFloat((points * config.pointValue).toFixed(2));

    await this.prisma.$transaction(async (tx) => {
      await tx.clients.update({
        where: { id: clientId },
        data: { loyaltyPoints: { decrement: points } },
      });

      await tx.loyalty_transactions.create({
        data: {
          clientId,
          type: 'REDEEMED',
          points: -points,
          description: `Canje de ${points} puntos por $${discountAmount} de descuento`,
        },
      });
    });

    return {
      success: true,
      pointsRedeemed: points,
      discountAmount,
      remainingPoints: client.loyaltyPoints - points,
    };
  }

  async adjustPoints(clientId: number, points: number, description: string) {
    const client = await this.prisma.clients.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Cliente no encontrado');

    await this.prisma.$transaction(async (tx) => {
      await tx.clients.update({
        where: { id: clientId },
        data: { loyaltyPoints: { increment: points } },
      });

      await tx.loyalty_transactions.create({
        data: {
          clientId,
          type: 'ADJUSTED',
          points,
          description: description || `Ajuste manual de ${points} puntos`,
        },
      });
    });

    return { success: true, newBalance: client.loyaltyPoints + points };
  }

  async getLeaderboard() {
    const clients = await this.prisma.clients.findMany({
      where: { loyaltyPoints: { gt: 0 } },
      orderBy: { loyaltyPoints: 'desc' },
      take: 20,
      select: {
        id: true,
        nombre: true,
        loyaltyPoints: true,
        loyaltyTotal: true,
        telefono: true,
      },
    });
    return clients;
  }
}
