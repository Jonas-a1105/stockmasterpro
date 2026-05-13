import { Controller, Get, Post, Patch, Delete, Body, Param, Query, ParseIntPipe, UseGuards } from '@nestjs/common';
import { TreasuryService } from './treasury.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/treasury')
@UseGuards(AuthGuard)
export class TreasuryController {
  constructor(private readonly treasuryService: TreasuryService) {}

  @Get('dashboard')
  getDashboard() {
    return this.treasuryService.getDashboard();
  }

  // Bank Accounts
  @Get('accounts')
  getAccounts() {
    return this.treasuryService.getAccounts();
  }

  @Post('accounts')
  createAccount(@Body() dto: { name: string; currency?: string; balance?: number; accountNumber?: string }) {
    return this.treasuryService.createAccount(dto);
  }

  @Patch('accounts/:id')
  updateAccount(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.treasuryService.updateAccount(id, dto);
  }

  @Delete('accounts/:id')
  deleteAccount(@Param('id', ParseIntPipe) id: number) {
    return this.treasuryService.deleteAccount(id);
  }

  // Transfers
  @Get('transfers')
  getTransfers(@Query('sourceId') sourceId?: string, @Query('destinationId') destinationId?: string) {
    return this.treasuryService.getTransfers(
      sourceId ? parseInt(sourceId) : undefined,
      destinationId ? parseInt(destinationId) : undefined,
    );
  }

  @Post('transfers')
  createTransfer(@Body() dto: {
    sourceId: number;
    destinationId: number;
    amount: number;
    currency?: string;
    reference?: string;
    notes?: string;
  }) {
    return this.treasuryService.createTransfer(dto);
  }
}
