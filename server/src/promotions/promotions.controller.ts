import { Controller, Get, Post, Patch, Delete, Body, Param, Query, ParseIntPipe, UseGuards } from '@nestjs/common';
import { PromotionsService } from './promotions.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/promotions')
@UseGuards(AuthGuard)
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get()
  findAll(@Query('active') active?: string) {
    return this.promotionsService.findAll(active === 'true');
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.promotionsService.findOne(id);
  }

  @Post()
  create(@Body() dto: {
    name: string;
    description?: string;
    type: string;
    value: number;
    startDate: string;
    endDate: string;
    productIds?: number[];
  }) {
    return this.promotionsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.promotionsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.promotionsService.delete(id);
  }

  @Post(':id/products')
  addProduct(@Param('id', ParseIntPipe) id: number, @Body() dto: { productId: number }) {
    return this.promotionsService.addProduct(id, dto.productId);
  }

  @Delete(':id/products/:productId')
  removeProduct(@Param('id', ParseIntPipe) id: number, @Param('productId', ParseIntPipe) productId: number) {
    return this.promotionsService.removeProduct(id, productId);
  }

  // Smart Pricing
  @Get('smart-rules/list')
  getSmartRules(@Query('productId') productId?: string) {
    return this.promotionsService.getSmartRules(productId ? parseInt(productId) : undefined);
  }

  @Post('smart-rules')
  createSmartRule(@Body() dto: {
    productId: number;
    conditionType: string;
    conditionValue: number;
    actionType: string;
    actionValue: number;
  }) {
    return this.promotionsService.createSmartRule(dto);
  }

  @Patch('smart-rules/:id')
  updateSmartRule(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.promotionsService.updateSmartRule(id, dto);
  }

  @Delete('smart-rules/:id')
  deleteSmartRule(@Param('id', ParseIntPipe) id: number) {
    return this.promotionsService.deleteSmartRule(id);
  }

  @Post('smart-rules/apply')
  applySmartRules() {
    return this.promotionsService.applySmartPricingRules();
  }
}
