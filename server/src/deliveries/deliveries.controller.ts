import { Controller, Get, Post, Patch, Body, Param, Query, ParseIntPipe, UseGuards } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/deliveries')
@UseGuards(AuthGuard)
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Get()
  findAll(@Query('status') status?: string) {
    return this.deliveriesService.findAll(status);
  }

  @Get('stats')
  getStats() {
    return this.deliveriesService.getStats();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.deliveriesService.findOne(id);
  }

  @Post()
  create(@Body() dto: {
    saleId: number;
    deliveryAddress?: string;
    deliveryCost?: number;
    estimatedTime?: string;
    notes?: string;
    driverId?: number;
  }) {
    return this.deliveriesService.create(dto);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { status: string; driverId?: number },
  ) {
    return this.deliveriesService.updateStatus(id, dto.status, dto.driverId);
  }

  // --- Drivers ---
  @Get('drivers/list')
  getDrivers(@Query('status') status?: string) {
    return this.deliveriesService.getDrivers(status);
  }

  @Post('drivers')
  createDriver(@Body() dto: { name: string; phone?: string; vehiclePlate?: string }) {
    return this.deliveriesService.createDriver(dto);
  }

  @Patch('drivers/:id')
  updateDriver(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { name?: string; phone?: string; vehiclePlate?: string; status?: string },
  ) {
    return this.deliveriesService.updateDriver(id, dto);
  }
}
