import { IsInt, IsNotEmpty, IsArray, IsOptional, IsString, IsNumber } from 'class-validator';

export class CreateCreditNoteDto {
  @IsInt()
  @IsNotEmpty()
  saleId: number;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsArray()
  @IsNotEmpty()
  items: Array<{
    productId: number;
    quantity: number;
  }>;
}
