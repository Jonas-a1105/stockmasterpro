import { IsNotEmpty, IsNumber, IsString, IsEnum, Min } from 'class-validator';

export enum AdjustmentType {
  ENTRADA = 'ENTRADA',
  SALIDA = 'SALIDA',
  MERMA = 'MERMA',
  CONSUMO = 'CONSUMO',
  CORRECCION_RESTA = 'CORRECCION_RESTA',
  CORRECCION_SUMA = 'CORRECCION_SUMA',
}

export class AdjustStockDto {
  @IsNumber()
  @IsNotEmpty()
  productId: number;

  @IsNumber()
  @IsNotEmpty()
  @Min(0.01)
  quantity: number;

  @IsEnum(AdjustmentType)
  @IsNotEmpty()
  tipo: AdjustmentType;

  @IsString()
  @IsNotEmpty()
  motivo: string;
}
