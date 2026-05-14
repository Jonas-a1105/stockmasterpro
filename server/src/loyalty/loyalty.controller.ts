import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { LoyaltyService } from './loyalty.service';

@ApiTags('Fidelización')
@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get(':clientId')
  @ApiOperation({ summary: 'Obtener saldo de puntos de un cliente' })
  getBalance(@Param('clientId', ParseIntPipe) clientId: number) {
    return this.loyaltyService.getBalance(clientId);
  }

  @Get(':clientId/history')
  @ApiOperation({ summary: 'Historial de transacciones de puntos' })
  getHistory(@Param('clientId', ParseIntPipe) clientId: number) {
    return this.loyaltyService.getHistory(clientId);
  }

  @Post(':clientId/redeem')
  @ApiOperation({ summary: 'Canjear puntos por descuento' })
  redeem(
    @Param('clientId', ParseIntPipe) clientId: number,
    @Body('points', ParseIntPipe) points: number,
  ) {
    return this.loyaltyService.redeemPoints(clientId, points);
  }

  @Post(':clientId/adjust')
  @ApiOperation({ summary: 'Ajustar puntos manualmente (admin)' })
  adjust(
    @Param('clientId', ParseIntPipe) clientId: number,
    @Body('points', ParseIntPipe) points: number,
    @Body('description') description: string,
  ) {
    return this.loyaltyService.adjustPoints(clientId, points, description);
  }

  @Get('leaderboard/top')
  @ApiOperation({ summary: 'Top clientes por puntos de fidelidad' })
  leaderboard() {
    return this.loyaltyService.getLeaderboard();
  }
}
