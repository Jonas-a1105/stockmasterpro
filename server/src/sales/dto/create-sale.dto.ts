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

export class CreateSaleDto {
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
}
