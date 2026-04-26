import {
  IsOptional,
  IsString,
  IsNumber,
  IsBoolean,
  IsIn,
} from 'class-validator';

export class UpdateSettingsDto {
  @IsString()
  @IsOptional()
  @IsIn(['manual', 'auto'])
  exchangeRateMode?: string;

  @IsNumber()
  @IsOptional()
  manualExchangeRate?: number;

  @IsBoolean()
  @IsOptional()
  notificationsEnabled?: boolean;
}
