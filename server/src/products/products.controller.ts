import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import * as path from 'path';
import * as fs from 'fs';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';

import { GetProductsDto } from './dto/get-products.dto';

@ApiTags('Productos')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Subir imagen de producto' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          cb(null, path.resolve(process.cwd(), '..', 'uploads'));
        },
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    return {
      success: true,
      url: `/uploads/${file.filename}`,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los productos con filtros' })
  async findAll(@Query() query: GetProductsDto) {
    return this.productsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un producto por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un producto' })
  async create(@Body() createProductDto: CreateProductDto) {
    const product = await this.productsService.create(createProductDto);
    return { success: true, id: product.id, data: product };
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar un producto' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    const product = await this.productsService.update(id, updateProductDto);
    return { success: true, id, data: product };
  }

  @Get('search-images')
  @ApiOperation({ summary: 'Proxy para búsqueda de imágenes externas' })
  async searchImages(@Query('q') q: string) {
    return this.productsService.searchExternalImages(q);
  }

  @Get('proxy-image')
  @ApiOperation({ summary: 'Proxy para servir imágenes externas sin CORS' })
  async proxyImage(@Query('url') url: string, @Res() res: Response) {
    const { data, contentType } = await this.productsService.proxyImage(url);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    return res.end(Buffer.from(data), 'binary');
  }

  @Get('categories')
  @ApiOperation({ summary: 'Obtener categorías de productos' })
  async getCategories() {
    return this.productsService.getCategories();
  }

  @Post('adjust')
  @ApiOperation({ summary: 'Ajustar stock manualmente' })
  async adjustStock(@Body() adjustStockDto: AdjustStockDto) {
    await this.productsService.adjustStock(adjustStockDto);
    return { success: true };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un producto' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.productsService.remove(id);
    return { success: true };
  }

  @Post('import')
  @ApiOperation({ summary: 'Importar productos masivamente' })
  async importProducts(@Body() items: any[]) {
    return this.productsService.importProducts(items);
  }
}
