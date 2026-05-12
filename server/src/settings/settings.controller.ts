import { Controller, Get, Post, Put, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Configuración')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Obtener la configuración global del sistema' })
  async getSettings() {
    return this.settingsService.getSettings();
  }

  @Put()
  @ApiOperation({ summary: 'Actualizar configuración global' })
  async update(@Body() updateSettingsDto: UpdateSettingsDto) {
    return this.settingsService.update(updateSettingsDto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Obtener historial de cambios o auditoría' })
  async getHistory() {
    return this.settingsService.getHistory();
  }

  @Post('sync')
  @ApiOperation({ summary: 'Sincronizar tasa de cambio de divisas' })
  async sync() {
    const rate = await this.settingsService.syncExchangeRate();
    return { success: !!rate, rate };
  }

  @Public()
  @Get('warmup')
  @ApiOperation({ summary: 'Pre-calentar el sistema (Prisma/DB)' })
  async warmup() {
    return this.settingsService.warmup();
  }
}
