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

  @IsNumber()
  @IsOptional()
  notificationsEnabled?: number;

  @IsString()
  @IsOptional()
  theme?: string;

  @IsString()
  @IsOptional()
  inventoryLayout?: string;

  @IsNumber()
  @IsOptional()
  taxRate?: number;

  @IsString()
  @IsOptional()
  businessName?: string;

  @IsString()
  @IsOptional()
  businessId?: string;

  @IsString()
  @IsOptional()
  businessAddress?: string;

  @IsString()
  @IsOptional()
  businessPhone?: string;

  @IsString()
  @IsOptional()
  businessEmail?: string;

  @IsString()
  @IsOptional()
  businessLogo?: string;

  @IsString()
  @IsOptional()
  ticketMessage?: string;

  @IsString()
  @IsOptional()
  ticketFooter?: string;

  @IsNumber()
  @IsOptional()
  showLogoOnTicket?: number;

  @IsNumber()
  @IsOptional()
  showUSDOnTicket?: number;
}
