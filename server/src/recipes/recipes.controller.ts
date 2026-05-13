import { Controller, Get, Post, Patch, Delete, Body, Param, ParseIntPipe, Req, UseGuards } from '@nestjs/common';
import { RecipesService } from './recipes.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/recipes')
@UseGuards(AuthGuard)
export class RecipesController {
  constructor(private readonly recipesService: RecipesService) {}

  @Get()
  findAll() {
    return this.recipesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.recipesService.findOne(id);
  }

  @Post()
  create(@Body() dto: {
    finalProductId: number;
    name: string;
    description?: string;
    ingredients: { ingredientId: number; quantity: number }[];
  }) {
    return this.recipesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.recipesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.recipesService.delete(id);
  }

  @Post(':id/produce')
  produce(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { quantity: number },
    @Req() req: any,
  ) {
    return this.recipesService.produce(id, dto.quantity, req.user?.id);
  }

  @Get(':id/capacity')
  capacity(@Param('id', ParseIntPipe) id: number) {
    return this.recipesService.checkProductionCapacity(id);
  }
}
