import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PromotionsService {
  constructor(private prisma: PrismaService) {}

  // ========== PROMOTIONS ==========
  async findAll(onlyActive = false) {
    const now = new Date();
    return this.prisma.promotions.findMany({
      where: onlyActive ? { isActive: true, startDate: { lte: now }, endDate: { gte: now } } : undefined,
      include: {
        products: {
          include: { product: { select: { id: true, nombre: true, sku: true, precio: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const promo = await this.prisma.promotions.findUnique({
      where: { id },
      include: { products: { include: { product: true } } },
    });
    if (!promo) throw new NotFoundException('Promoción no encontrada');
    return promo;
  }

  async create(dto: {
    name: string;
    description?: string;
    type: string;
    value: number;
    startDate: string;
    endDate: string;
    productIds?: number[];
  }) {
    const validTypes = ['DISCOUNT_PERCENTAGE', 'DISCOUNT_FIXED', 'BOGO'];
    if (!validTypes.includes(dto.type)) {
      throw new BadRequestException(`Tipo de promoción inválido. Válidos: ${validTypes.join(', ')}`);
    }

    return this.prisma.promotions.create({
      data: {
        name: dto.name,
        description: dto.description,
        type: dto.type,
        value: dto.value,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        isActive: true,
        products: dto.productIds?.length
          ? { create: dto.productIds.map((pid) => ({ productId: pid })) }
          : undefined,
      },
      include: { products: { include: { product: true } } },
    });
  }

  async update(id: number, dto: {
    name?: string;
    description?: string;
    type?: string;
    value?: number;
    startDate?: string;
    endDate?: string;
    isActive?: boolean;
  }) {
    const promo = await this.prisma.promotions.findUnique({ where: { id } });
    if (!promo) throw new NotFoundException('Promoción no encontrada');

    return this.prisma.promotions.update({
      where: { id },
      data: {
        ...dto,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  async addProduct(promotionId: number, productId: number) {
    const promo = await this.prisma.promotions.findUnique({ where: { id: promotionId } });
    if (!promo) throw new NotFoundException('Promoción no encontrada');
    return this.prisma.promotion_products.create({ data: { promotionId, productId } });
  }

  async removeProduct(promotionId: number, productId: number) {
    return this.prisma.promotion_products.deleteMany({ where: { promotionId, productId } });
  }

  async delete(id: number) {
    const promo = await this.prisma.promotions.findUnique({ where: { id } });
    if (!promo) throw new NotFoundException('Promoción no encontrada');
    return this.prisma.promotions.delete({ where: { id } });
  }

  /**
   * Evalúa si un producto tiene una promoción activa y retorna el precio con descuento.
   */
  async getDiscountedPrice(productId: number, basePrice: number): Promise<{ finalPrice: number; discount: number; promotion: any }> {
    const now = new Date();
    const activePromo = await this.prisma.promotion_products.findFirst({
      where: {
        productId,
        promotion: {
          isActive: true,
          startDate: { lte: now },
          endDate: { gte: now },
        },
      },
      include: { promotion: true },
    });

    if (!activePromo) return { finalPrice: basePrice, discount: 0, promotion: null };

    const promo = activePromo.promotion;
    let finalPrice = basePrice;
    let discount = 0;

    if (promo.type === 'DISCOUNT_PERCENTAGE') {
      discount = (basePrice * promo.value) / 100;
      finalPrice = basePrice - discount;
    } else if (promo.type === 'DISCOUNT_FIXED') {
      discount = promo.value;
      finalPrice = Math.max(0, basePrice - discount);
    }

    return { finalPrice: Math.round(finalPrice * 100) / 100, discount, promotion: promo };
  }

  // ========== SMART PRICING RULES ==========
  async getSmartRules(productId?: number) {
    return this.prisma.smart_pricing_rules.findMany({
      where: productId ? { productId } : undefined,
      include: { product: { select: { id: true, nombre: true, sku: true, precio: true, stock: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSmartRule(dto: {
    productId: number;
    conditionType: string;
    conditionValue: number;
    actionType: string;
    actionValue: number;
  }) {
    const validConditions = ['LOW_STOCK', 'LOW_ROTATION', 'EXPIRING_SOON'];
    const validActions = ['INCREASE_PERCENTAGE', 'DECREASE_PERCENTAGE'];

    if (!validConditions.includes(dto.conditionType)) {
      throw new BadRequestException(`conditionType inválido. Válidos: ${validConditions.join(', ')}`);
    }
    if (!validActions.includes(dto.actionType)) {
      throw new BadRequestException(`actionType inválido. Válidos: ${validActions.join(', ')}`);
    }

    return this.prisma.smart_pricing_rules.create({
      data: dto,
      include: { product: true },
    });
  }

  async updateSmartRule(id: number, dto: { isActive?: boolean; conditionValue?: number; actionValue?: number }) {
    return this.prisma.smart_pricing_rules.update({ where: { id }, data: dto });
  }

  async deleteSmartRule(id: number) {
    return this.prisma.smart_pricing_rules.delete({ where: { id } });
  }

  /**
   * Aplica reglas de Smart Pricing activas y ajusta precios automáticamente.
   * Se ejecuta periódicamente o bajo demanda.
   */
  async applySmartPricingRules(): Promise<{ applied: number; adjustments: any[] }> {
    const rules = await this.prisma.smart_pricing_rules.findMany({
      where: { isActive: true },
      include: { product: true },
    });

    const adjustments: any[] = [];

    for (const rule of rules) {
      const product = rule.product;
      let shouldApply = false;

      if (rule.conditionType === 'LOW_STOCK' && product.stock <= rule.conditionValue) {
        shouldApply = true;
      }

      if (shouldApply) {
        const currentPrice = product.precio;
        let newPrice = currentPrice;

        if (rule.actionType === 'DECREASE_PERCENTAGE') {
          newPrice = currentPrice * (1 - rule.actionValue / 100);
        } else if (rule.actionType === 'INCREASE_PERCENTAGE') {
          newPrice = currentPrice * (1 + rule.actionValue / 100);
        }

        newPrice = Math.round(newPrice * 100) / 100;

        await this.prisma.products.update({
          where: { id: product.id },
          data: { precio: newPrice },
        });

        adjustments.push({
          productId: product.id,
          productName: product.nombre,
          oldPrice: currentPrice,
          newPrice,
          rule: `${rule.conditionType} → ${rule.actionType} ${rule.actionValue}%`,
        });
      }
    }

    return { applied: adjustments.length, adjustments };
  }
}
