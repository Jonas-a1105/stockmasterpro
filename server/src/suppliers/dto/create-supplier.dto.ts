import { IsNotEmpty, IsString, IsEmail, IsOptional } from 'class-validator';

export class CreateSupplierDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @IsString()
  @IsNotEmpty({ message: 'El RIF es obligatorio' })
  rif: string;

  @IsString()
  @IsOptional()
  tipoIdentificacion?: string;

  @IsString()
  @IsOptional()
  contacto?: string;

  @IsEmail({}, { message: 'El formato del email es inválido' })
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  telefono?: string;

  @IsString()
  @IsOptional()
  direccion?: string;

  @IsString()
  @IsOptional()
  categoria?: string;

  @IsString()
  @IsOptional()
  estado?: string;
}
