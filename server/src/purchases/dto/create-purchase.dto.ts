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

export class CreatePurchaseItemDto {
  @IsNumber()
  @IsNotEmpty()
  id: number; // Identificador del producto

  @IsNumber()
  @Min(1)
  cantidad: number;

  @IsNumber()
  @Min(0)
  costo: number;

  @IsString()
  @IsOptional()
  lote?: string;

  @IsString()
  @IsOptional()
  vencimiento?: string;
}

export class CreatePurchaseDto {
  @IsNumber()
  @IsNotEmpty()
  supplierId: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseItemDto)
  items: CreatePurchaseItemDto[];

  @IsNumber()
  @Min(0)
  total: number;

  @IsString()
  @IsNotEmpty()
  metodoPago: string;

  @IsString()
  @IsOptional()
  referencia?: string;

  @IsString()
  @IsOptional()
  notas?: string;
}
