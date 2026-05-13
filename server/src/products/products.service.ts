import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdjustStockDto, AdjustmentType } from './dto/adjust-stock.dto';
import { Decimal } from 'decimal.js';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { MovementsService } from '../movements/movements.service';

import { GetProductsDto } from './dto/get-products.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly common: CommonService,
    private readonly httpService: HttpService,
    private readonly movements: MovementsService,
  ) {}

  private mapProduct(product: any) {
    let variaciones = [];
    let historial = [];

    try {
      variaciones = product.variaciones
        ? typeof product.variaciones === 'string'
          ? JSON.parse(product.variaciones)
          : product.variaciones
        : [];
    } catch (e) {
      console.warn(`⚠️ Error parsing variaciones for product ${product.id}`);
      variaciones = [];
    }

    try {
      historial = product.historial
        ? typeof product.historial === 'string'
          ? JSON.parse(product.historial)
          : product.historial
        : [];
    } catch (e) {
      console.warn(`⚠️ Error parsing historial for product ${product.id}`);
      historial = [];
    }

    return {
      ...product,
      // Conversiones de tipos para el Frontend
      precio: Number(product.precio),
      precioVES: product.precioVES ? Number(product.precioVES) : 0,
      costo: product.costo ? Number(product.costo) : 0,
      stock: Number(product.stock),
      stockMin: product.stockMin ? Number(product.stockMin) : 0,
      puntoReorden:
        product.puntoReorden != null ? Number(product.puntoReorden) : 0,

      // Nuevos campos de precios y márgenes
      precioMinimo: product.precioMinimo ? Number(product.precioMinimo) : 0,
      precioMayoreo: product.precioMayoreo ? Number(product.precioMayoreo) : 0,
      cantidadMayoreo: product.cantidadMayoreo
        ? Number(product.cantidadMayoreo)
        : 1,
      margenMayoreo: product.margenMayoreo ? Number(product.margenMayoreo) : 0,
      margenSeguridad: product.margenSeguridad
        ? Number(product.margenSeguridad)
        : 0,

      variaciones,
      historial,

      // Gestión de imagen
      img: product.image
        ? product.image.startsWith('http') ||
          product.image.startsWith('/uploads/')
          ? product.image
          : `/uploads/${product.image}`
        : '/uploads/placeholder.png',
    };
  }

  async findAll(params: GetProductsDto) {
    try {
      const {
        page = 1,
        limit = 50,
        search,
        categoria,
        status,
        exactSku,
      } = params;

      const skip = (page - 1) * limit;
      const where: any = {};

      if (exactSku) {
        where.sku = exactSku;
      } else if (search) {
        where.OR = [
          { nombre: { contains: search } },
          { sku: { contains: search } },
        ];
      }

      if (categoria && categoria !== 'todos') {
        where.categoria = categoria;
      }

      if (status) {
        where.estado = status;
      }

      const [total, rows] = await Promise.all([
        this.prisma.products.count({ where }),
        this.prisma.products.findMany({
          where,
          skip,
          take: limit,
          orderBy: { id: 'desc' },
          include: {
            batches: {
              where: {
                stock: { gt: 0 },
                expirationDate: { not: null }
              },
              select: { expirationDate: true }
            }
          }
        }),
      ]);

      const today = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(today.getDate() + 30);

      return {
        data: rows.map((r) => {
          const hasExpiringBatch = r.batches.some(b => {
            if (!b.expirationDate) return false;
            const expiryDate = new Date(b.expirationDate);
            return expiryDate <= thirtyDaysFromNow;
          });
          
          return {
            ...this.mapProduct(r),
            hasExpiringBatch
          };
        }),
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('❌ Error en findAll Products:', error);
      // Retornar estructura básica para evitar que el frontend explote al parsear JSON
      return {
        data: [],
        pagination: { total: 0, page: 1, limit: 50, pages: 0 },
        error: 'Error interno al cargar productos',
      };
    }
  }

  async findOne(id: number) {
    const product = await this.prisma.products.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return this.mapProduct(product);
  }

  async create(dto: CreateProductDto) {
    const rate = await this.common.getCurrentExchangeRate();

    // Cálculo de alta precisión con Decimal.js
    const precio = new Decimal(dto.precio);
    const precioVES = precio.mul(rate).toDecimalPlaces(2);

    const stock = dto.stock || 0;
    const stockMin = dto.stockMin || 0;

    let estado = 'DISPONIBLE';
    if (stock === 0) estado = 'AGOTADO';
    else if (stock <= stockMin) estado = 'BAJO_STOCK';

    // Auto-persistencia de imagen si es externa
    let imagePath = dto.img || dto.image || '';
    if (imagePath.startsWith('http')) {
      try {
        imagePath = await this.downloadExternalImage(imagePath);
      } catch (err) {
        console.warn(`⚠️ No se pudo descargar imagen externa: ${err.message}`);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.products.create({
        data: {
          nombre: dto.nombre,
          sku: dto.sku,
          categoria: dto.categoria || 'General',
          subcategoria: dto.subcategoria,
          marca: dto.marca,
          descripcionLarga: dto.descripcionLarga,
          precio: precio.toNumber(),
          precioVES: precioVES.toNumber(),
          costo: dto.costo || 0,
          margen: dto.margen != null ? String(dto.margen) : null,
          stock,
          stockMin,
          puntoReorden: dto.puntoReorden ?? 0,
          estado,
          image: imagePath,
          unidad: dto.unidad || 'Unidad',
          vencimiento: dto.vencimiento,
          ubicacion: dto.ubicacion,
          proveedor: dto.proveedor,
          contactoProveedor: dto.contactoProveedor,
          presentacion: dto.presentacion,
          iva: dto.iva || '0%',
          variaciones: JSON.stringify(dto.variaciones || []),
          historial: JSON.stringify([]),
          // Nuevos campos
          cantidadMayoreo: dto.cantidadMayoreo ?? 1,
          precioMayoreo: dto.precioMayoreo ?? 0,
          precioMinimo: dto.precioMinimo ?? 0,
          margenMayoreo: dto.margenMayoreo ?? 0,
          margenSeguridad: dto.margenSeguridad ?? 0,
        },
      });

      await this.movements.create(
        {
          productId: product.id,
          tipo: 'ENTRADA',
          cantidad: stock,
          motivo: 'Inventario Inicial',
        },
        tx,
      );

      await this.common.logAudit(
        null,
        'CREACIÓN',
        'PRODUCTOS',
        {
          nombre: dto.nombre,
          sku: dto.sku,
        },
        tx,
      );

      return product;
    });
  }

  async update(id: number, dto: UpdateProductDto) {
    const existing = await this.prisma.products.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Producto no encontrado');

    const rate = await this.common.getCurrentExchangeRate();

    const precio = new Decimal(dto.precio ?? existing.precio);
    const precioVES = precio.mul(rate).toDecimalPlaces(2);

    const stock = dto.stock ?? existing.stock;
    const stockMin = dto.stockMin ?? existing.stockMin;

    let estado = 'DISPONIBLE';
    if (stock === 0) estado = 'AGOTADO';
    else if (stock <= stockMin) estado = 'BAJO_STOCK';

    // Auto-persistencia de imagen si es externa
    let imagePath = dto.img ?? dto.image;
    if (imagePath && imagePath.startsWith('http')) {
      try {
        imagePath = await this.downloadExternalImage(imagePath);
      } catch (err) {
        console.warn(
          `⚠️ No se pudo descargar imagen externa en update: ${err.message}`,
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.products.update({
        where: { id },
        data: {
          nombre: dto.nombre,
          sku: dto.sku,
          categoria: dto.categoria,
          subcategoria: dto.subcategoria,
          marca: dto.marca,
          descripcionLarga: dto.descripcionLarga,
          precio: precio.toNumber(),
          precioVES: precioVES.toNumber(),
          costo: dto.costo,
          margen: dto.margen != null ? String(dto.margen) : undefined,
          stock,
          stockMin,
          puntoReorden: dto.puntoReorden,
          estado,
          image: imagePath,
          unidad: dto.unidad,
          vencimiento: dto.vencimiento,
          ubicacion: dto.ubicacion,
          proveedor: dto.proveedor,
          contactoProveedor: dto.contactoProveedor,
          presentacion: dto.presentacion,
          iva: dto.iva,
          variaciones: dto.variaciones
            ? JSON.stringify(dto.variaciones)
            : undefined,
          // Nuevos campos
          cantidadMayoreo: dto.cantidadMayoreo,
          precioMayoreo: dto.precioMayoreo,
          precioMinimo: dto.precioMinimo,
          margenMayoreo: dto.margenMayoreo,
          margenSeguridad: dto.margenSeguridad,
        },
      });

      await this.common.logAudit(
        null,
        'EDICIÓN',
        'PRODUCTOS',
        {
          before: existing,
          after: updated,
        },
        tx,
      );
      return this.mapProduct(updated);
    });
  }

  async remove(id: number) {
    await this.prisma.products.delete({ where: { id } });
    await this.common.logAudit(null, 'ELIMINACIÓN', 'PRODUCTOS', { id });
    return { success: true };
  }

  async adjustStock(dto: AdjustStockDto) {
    const { productId, quantity, tipo, motivo } = dto;

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.products.findUnique({
        where: { id: productId },
      });
      if (!product) throw new NotFoundException('Producto no encontrado');

      const currentStock = new Decimal(product.stock);
      const adjustment = new Decimal(quantity);
      let newStock: Decimal;

      const isPositive = [
        AdjustmentType.ENTRADA,
        AdjustmentType.CORRECCION_SUMA,
      ].includes(tipo);

      if (isPositive) {
        newStock = currentStock.plus(adjustment);
      } else {
        newStock = currentStock.minus(adjustment);
      }

      const stockMin = product.stockMin || 0;
      const stockNum = newStock.toNumber();

      let estado = 'DISPONIBLE';
      if (stockNum === 0) estado = 'AGOTADO';
      else if (stockNum <= stockMin) estado = 'BAJO_STOCK';

      const updated = await tx.products.update({
        where: { id: productId },
        data: {
          stock: stockNum,
          estado,
        },
      });

      await this.movements.create(
        {
          productId,
          tipo,
          cantidad: quantity,
          motivo,
        },
        tx,
      );
      await this.common.logAudit(
        null,
        'AJUSTE_STOCK',
        'INVENTARIO',
        {
          productId,
          tipo,
          quantity,
          motivo,
        },
        tx,
      );

      return updated;
    });
  }

  async getCategories() {
    const products = await this.prisma.products.findMany({
      select: { categoria: true },
      distinct: ['categoria'],
    });
    return products.map((p) => p.categoria).filter(Boolean);
  }

  async searchExternalImages(q: string) {
    try {
      if (!q) return { images: [] };

      // Axios with 5s timeout to prevent hangs
      const response = await firstValueFrom(
        this.httpService.get(
          `https://lexica.art/api/v1/search?q=${encodeURIComponent(q)}`,
          {
            timeout: 5000,
            headers: { Accept: 'application/json' },
          },
        ),
      );

      return response.data;
    } catch (err) {
      console.warn(
        '⚠️ Lexica API failed or timed out. Using fallback prompts.',
      );

      // Fallback: Generate backend-provided reliable prompts if Lexica is down
      const fallbacks = [
        {
          id: 'fb1',
          src: `https://image.pollinations.ai/prompt/${encodeURIComponent(q)} product photography studio lighting?width=512&height=512&nologo=true`,
        },
        {
          id: 'fb2',
          src: `https://image.pollinations.ai/prompt/${encodeURIComponent(q)} high-end commercial packaging?width=512&height=512&nologo=true`,
        },
        {
          id: 'fb3',
          src: `https://image.pollinations.ai/prompt/${encodeURIComponent(q)} professional retail display?width=512&height=512&nologo=true`,
        },
        {
          id: 'fb4',
          src: `https://image.pollinations.ai/prompt/${encodeURIComponent(q)} clean minimal background advertising?width=512&height=512&nologo=true`,
        },
      ];

      return { images: fallbacks };
    }
  }

  async proxyImage(url: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          responseType: 'arraybuffer',
          timeout: 10000,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          },
        }),
      );

      const contentType = response.headers['content-type'] || 'image/jpeg';
      return {
        data: response.data,
        contentType,
      };
    } catch (error) {
      console.error('❌ Proxy Image Error:', error.message);
      throw new NotFoundException('Could not proxy image');
    }
  }

  /**
   * Descarga una imagen externa y la guarda localmente en /uploads
   */
  async downloadExternalImage(url: string): Promise<string> {
    try {
      console.log(`📥 Descargando imagen externa: ${url}`);
      const response = await firstValueFrom(
        this.httpService.get(url, {
          responseType: 'arraybuffer',
          timeout: 15000,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          },
        }),
      );

      // Determinar nombre y ruta
      const ext =
        this.getExtensionFromContentType(response.headers['content-type']) ||
        '.jpg';
      const fileName = `product_${randomUUID()}${ext}`;
      const uploadDir = path.join(process.cwd(), '..', 'uploads');
      const filePath = path.join(uploadDir, fileName);

      // Asegurar que existe el directorio
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      await fs.promises.writeFile(filePath, Buffer.from(response.data));
      console.log(`✅ Imagen guardada localmente: ${fileName}`);

      return fileName; // Retornamos solo el nombre para que el mapProduct le ponga el prefijo /uploads/
    } catch (error) {
      console.error('❌ Error al descargar imagen:', error.message);
      return url; // Si falla, devolvemos la URL original como fallback
    }
  }

  private getExtensionFromContentType(contentType: string): string {
    if (contentType?.includes('image/png')) return '.png';
    if (contentType?.includes('image/webp')) return '.webp';
    if (contentType?.includes('image/gif')) return '.gif';
    return '.jpg';
  }

  async importProducts(items: any[]) {
    const rate = await this.common.getCurrentExchangeRate();
    const results = {
      total: items.length,
      success: 0,
      errors: [] as any[],
    };

    for (const item of items) {
      try {
        const sku = String(item.sku || '').trim();
        if (!sku) throw new Error('SKU requerido');

        const existing = await this.prisma.products.findUnique({ where: { sku } });
        if (existing) {
          throw new Error(`Producto con SKU ${sku} ya existe`);
        }

        const precio = new Decimal(item.precio || 0);
        const precioVES = precio.mul(rate).toDecimalPlaces(2);
        const stock = parseInt(item.stock) || 0;
        const stockMin = parseInt(item.stockMin) || 0;

        let estado = 'DISPONIBLE';
        if (stock === 0) estado = 'AGOTADO';
        else if (stock <= stockMin) estado = 'BAJO_STOCK';

        await this.prisma.$transaction(async (tx) => {
          const product = await tx.products.create({
            data: {
              nombre: String(item.nombre || 'Producto sin nombre'),
              sku,
              categoria: String(item.categoria || 'General'),
              precio: precio.toNumber(),
              precioVES: precioVES.toNumber(),
              stock,
              stockMin,
              unidad: String(item.unidad || 'UND'),
              estado,
            }
          });

          if (stock > 0) {
            const batch = await tx.product_batches.create({
              data: {
                productId: product.id,
                batchNumber: 'INICIAL',
                stock,
              }
            });

            await this.movements.create({
              productId: product.id,
              batchId: batch.id,
              tipo: 'ENTRADA',
              cantidad: stock,
              motivo: 'Carga inicial masiva',
            }, tx);
          }
        });

        results.success++;
      } catch (err) {
        results.errors.push({ item: item.nombre || 'Desconocido', error: err.message });
      }
    }

    if (results.success > 0) {
      await this.prisma.audit_log.create({
        data: {
          accion: 'IMPORTACIÓN MASIVA',
          entidad: 'PRODUCTOS',
          detalles: `Importación exitosa de ${results.success} productos. Fallidos: ${results.errors.length}`,
          fecha: new Date().toISOString(),
        }
      });
    }

    return results;
  }
}
