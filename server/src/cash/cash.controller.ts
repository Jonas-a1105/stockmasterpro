import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { CashService } from './cash.service';
import { OpenCashDto, CloseCashDto, CreateMovementDto } from './dto/cash.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Caja')
@ApiBearerAuth()
@Controller('cash')
export class CashController {
  constructor(private readonly cashService: CashService) {}

  @Get('current')
  @ApiOperation({ summary: 'Obtener la sesión de caja activa del usuario' })
  async getCurrent(@GetUser('id') userId: number) {
    return this.cashService.getCurrentSession(userId);
  }

  @Post('open')
  @ApiOperation({ summary: 'Abrir una nueva sesión de caja' })
  async open(@GetUser('id') userId: number, @Body() dto: OpenCashDto) {
    return this.cashService.openSession(userId, dto.initialAmount, dto.notes);
  }

  @Post('movement')
  @ApiOperation({
    summary: 'Registrar un movimiento (ingreso/egreso) en la caja actual',
  })
  async addMovement(
    @GetUser('id') userId: number,
    @Body() dto: CreateMovementDto,
  ) {
    return this.cashService.addMovement(
      userId,
      dto.type,
      dto.amount,
      dto.description,
    );
  }

  @Post('close/:id')
  @ApiOperation({ summary: 'Cerrar una sesión de caja' })
  async close(
    @Param('id', ParseIntPipe) sessionId: number,
    @Body() dto: CloseCashDto,
  ) {
    return this.cashService.closeSession(
      sessionId,
      dto.actualAmount,
      dto.notes,
    );
  }

  @Get('history')
  @ApiOperation({ summary: 'Obtener historial de sesiones de caja' })
  async getHistory(@GetUser('id') userId: number) {
    return this.cashService.getSessionHistory(userId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener una sesión de caja por ID (para reimprimir Reporte Z)',
  })
  async getById(@Param('id', ParseIntPipe) sessionId: number) {
    return this.cashService.getSessionById(sessionId);
  }
}
