import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class OpenCashDto {
  @ApiProperty({ description: 'Monto inicial en caja', example: 100 })
  @IsNumber()
  @Min(0)
  initialAmount: number;

  @ApiProperty({
    description: 'Notas opcionales',
    example: 'Apertura de turno mañana',
    required: false,
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class CloseCashDto {
  @ApiProperty({ description: 'Monto real contado en caja', example: 550 })
  @IsNumber()
  @Min(0)
  actualAmount: number;

  @ApiProperty({
    description: 'Notas opcionales sobre el cierre',
    example: 'Faltante de 1$ por cambio',
    required: false,
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class CreateMovementDto {
  @ApiProperty({
    description: 'Tipo de movimiento',
    example: 'OUT',
    enum: ['IN', 'OUT'],
  })
  @IsString()
  type: string;

  @ApiProperty({ description: 'Monto del movimiento', example: 5.5 })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ description: 'Descripción o motivo', example: 'Pago de agua' })
  @IsString()
  description: string;
}
