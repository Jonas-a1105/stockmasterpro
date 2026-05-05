import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsString()
  @IsNotEmpty()
  sku: string;

  @IsNumber()
  @Min(0)
  precio: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  precioVES?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  costo?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  margen?: number;

  @IsString()
  @IsOptional()
  categoria?: string;

  @IsString()
  @IsOptional()
  subcategoria?: string;

  @IsString()
  @IsOptional()
  marca?: string;

  @IsString()
  @IsOptional()
  descripcionLarga?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  stock?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  stockMin?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  puntoReorden?: number;

  @IsString()
  @IsOptional()
  unidad?: string;

  @IsString()
  @IsOptional()
  img?: string;

  @IsString()
  @IsOptional()
  image?: string;

  @IsString()
  @IsOptional()
  vencimiento?: string;

  @IsString()
  @IsOptional()
  ubicacion?: string;

  @IsString()
  @IsOptional()
  proveedor?: string;

  @IsString()
  @IsOptional()
  contactoProveedor?: string;

  @IsString()
  @IsOptional()
  presentacion?: string;

  @IsString()
  @IsOptional()
  iva?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  precioMinimo?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  margenSeguridad?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  precioMayoreo?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  cantidadMayoreo?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  margenMayoreo?: number;

  @IsArray()
  @IsOptional()
  variaciones?: any[];
}
