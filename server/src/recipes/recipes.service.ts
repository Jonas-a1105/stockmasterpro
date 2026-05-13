import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RecipesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.recipes.findMany({
      include: {
        finalProduct: { select: { id: true, nombre: true, sku: true, stock: true } },
        ingredients: {
          include: {
            ingredient: { select: { id: true, nombre: true, sku: true, stock: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const recipe = await this.prisma.recipes.findUnique({
      where: { id },
      include: {
        finalProduct: true,
        ingredients: {
          include: { ingredient: true },
        },
      },
    });
    if (!recipe) throw new NotFoundException('Receta no encontrada');
    return recipe;
  }

  async create(dto: {
    finalProductId: number;
    name: string;
    description?: string;
    ingredients: { ingredientId: number; quantity: number }[];
  }) {
    const product = await this.prisma.products.findUnique({ where: { id: dto.finalProductId } });
    if (!product) throw new NotFoundException('Producto final no encontrado');

    const existing = await this.prisma.recipes.findUnique({ where: { finalProductId: dto.finalProductId } });
    if (existing) throw new BadRequestException('Este producto ya tiene una receta asignada');

    return this.prisma.recipes.create({
      data: {
        finalProductId: dto.finalProductId,
        name: dto.name,
        description: dto.description,
        ingredients: {
          create: dto.ingredients.map((ing) => ({
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
          })),
        },
      },
      include: {
        finalProduct: true,
        ingredients: { include: { ingredient: true } },
      },
    });
  }

  async update(id: number, dto: {
    name?: string;
    description?: string;
    ingredients?: { ingredientId: number; quantity: number }[];
  }) {
    const recipe = await this.prisma.recipes.findUnique({ where: { id } });
    if (!recipe) throw new NotFoundException('Receta no encontrada');

    // If replacing ingredients, delete and recreate
    if (dto.ingredients) {
      await this.prisma.recipe_ingredients.deleteMany({ where: { recipeId: id } });
    }

    return this.prisma.recipes.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        ingredients: dto.ingredients
          ? { create: dto.ingredients.map((ing) => ({ ingredientId: ing.ingredientId, quantity: ing.quantity })) }
          : undefined,
      },
      include: { finalProduct: true, ingredients: { include: { ingredient: true } } },
    });
  }

  async delete(id: number) {
    const recipe = await this.prisma.recipes.findUnique({ where: { id } });
    if (!recipe) throw new NotFoundException('Receta no encontrada');
    return this.prisma.recipes.delete({ where: { id } });
  }

  /**
   * Produce N units of the final product by consuming the required ingredients from stock.
   * This is the core manufacturing operation.
   */
  async produce(recipeId: number, quantity: number, userId?: number) {
    return this.prisma.$transaction(async (tx) => {
      const recipe = await tx.recipes.findUnique({
        where: { id: recipeId },
        include: {
          finalProduct: true,
          ingredients: { include: { ingredient: true } },
        },
      });
      if (!recipe) throw new NotFoundException('Receta no encontrada');
      if (quantity <= 0) throw new BadRequestException('La cantidad a producir debe ser mayor a 0');

      // Validate ingredient stock
      for (const ing of recipe.ingredients) {
        const required = ing.quantity * quantity;
        if (ing.ingredient.stock < required) {
          throw new BadRequestException(
            `Stock insuficiente del ingrediente "${ing.ingredient.nombre}". Disponible: ${ing.ingredient.stock}, Requerido: ${required}`,
          );
        }
      }

      // Deduct ingredients and log movements
      for (const ing of recipe.ingredients) {
        const required = ing.quantity * quantity;
        await tx.products.update({
          where: { id: ing.ingredientId },
          data: { stock: { decrement: required } },
        });
        await tx.product_movements.create({
          data: {
            productId: ing.ingredientId,
            tipo: 'SALIDA',
            cantidad: required,
            motivo: `Producción: ${quantity} x ${recipe.finalProduct.nombre}`,
            usuario: userId?.toString() ?? 'sistema',
            fecha: new Date().toISOString(),
          },
        });
      }

      // Increase final product stock
      await tx.products.update({
        where: { id: recipe.finalProductId },
        data: { stock: { increment: quantity } },
      });
      await tx.product_movements.create({
        data: {
          productId: recipe.finalProductId,
          tipo: 'ENTRADA',
          cantidad: quantity,
          motivo: `Producción s/ receta: ${recipe.name}`,
          usuario: userId?.toString() ?? 'sistema',
          fecha: new Date().toISOString(),
        },
      });

      return {
        message: `Producción completada: ${quantity} unidades de "${recipe.finalProduct.nombre}"`,
        recipeId,
        quantity,
      };
    });
  }

  /**
   * Check how many units can be produced with current stock.
   */
  async checkProductionCapacity(recipeId: number) {
    const recipe = await this.prisma.recipes.findUnique({
      where: { id: recipeId },
      include: { ingredients: { include: { ingredient: true } } },
    });
    if (!recipe) throw new NotFoundException('Receta no encontrada');

    const capacities = recipe.ingredients.map((ing) => ({
      ingredientId: ing.ingredientId,
      ingredientName: ing.ingredient.nombre,
      required: ing.quantity,
      available: ing.ingredient.stock,
      maxUnits: Math.floor(ing.ingredient.stock / ing.quantity),
    }));

    const maxProduction = Math.min(...capacities.map((c) => c.maxUnits));
    return { maxProduction, ingredients: capacities };
  }
}
