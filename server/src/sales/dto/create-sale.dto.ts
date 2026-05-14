import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsOptional,
  ValidateNested,
  IsArray,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSaleItemDto {
  @IsNumber()
  @IsNotEmpty()
  id: number; // Identificador del producto

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  precio: number;
}

export class CreatePaymentDto {
  @IsString()
  @IsNotEmpty()
  metodoPago: string;

  @IsNumber()
  @Min(0)
  monto: number;

  @IsString()
  @IsOptional()
  referencia?: string;

  @IsNumber()
  @IsOptional()
  montoVES?: number;

  @IsNumber()
  @IsOptional()
  tasa?: number;
}

export class CreateSaleDto {
  @IsNumber()
  @IsOptional()
  saleId?: number;

  @IsNumber()
  @IsOptional()
  clientId?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  cart: CreateSaleItemDto[];

  @IsNumber()
  @Min(0)
  total: number;

  @IsString()
  @IsNotEmpty()
  metodoPago: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreatePaymentDto)
  payments?: CreatePaymentDto[];

  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  nota?: string;

  @IsString()
  @IsOptional()
  referencia?: string;

  @IsOptional()
  isBcv?: boolean;

  @IsNumber()
  @IsOptional()
  tasaCambio?: number;

  @IsOptional()
  isShadow?: boolean;
}
