import { Controller, Get, Post, Body, Param, Put } from '@nestjs/common';
import { BranchesService } from './branches.service';

@Controller('branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get()
  findAll() {
    return this.branchesService.findAll();
  }

  @Get('transfers')
  getTransfers() {
    return this.branchesService.getTransfers();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.branchesService.findOne(+id);
  }

  @Post()
  create(@Body() data: { name: string; address?: string; phone?: string }) {
    return this.branchesService.create(data);
  }

  @Post('transfers')
  createTransfer(@Body() data: {
    sourceBranchId: number;
    destBranchId: number;
    productId: number;
    quantity: number;
    reference?: string;
    userId?: number;
  }) {
    return this.branchesService.createTransfer(data);
  }

  @Put('transfers/:id/status')
  updateTransferStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.branchesService.updateTransferStatus(+id, body.status);
  }
}
