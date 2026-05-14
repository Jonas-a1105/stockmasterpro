import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Query,
} from '@nestjs/common';
import { InventoryAuditService } from './inventory-audit.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('inventory-audit')
@UseGuards(AuthGuard)
export class InventoryAuditController {
  constructor(private readonly auditService: InventoryAuditService) {}

  @Post('start')
  startAudit(@Body() data: { usuario: string; notas?: string; blindAudit?: boolean }) {
    return this.auditService.startAudit(data);
  }

  @Get('active')
  getActiveAudit() {
    return this.auditService.getActiveAudit();
  }

  @Post(':id/item')
  addItem(
    @Param('id', ParseIntPipe) auditId: number,
    @Body() data: { productId: number; stockFisico: number },
  ) {
    return this.auditService.addItem(auditId, data);
  }

  @Post(':id/finish')
  finishAudit(@Param('id', ParseIntPipe) id: number) {
    return this.auditService.finishAudit(id);
  }

  @Get('history')
  listAudits() {
    return this.auditService.listAudits();
  }

  @Get('time-machine')
  timeMachine(@Query('targetDate') targetDate: string) {
    if (!targetDate) {
      throw new Error('targetDate is required');
    }
    return this.auditService.timeMachine(targetDate);
  }

  @Get(':id')
  getAuditDetail(@Param('id', ParseIntPipe) id: number) {
    return this.auditService.getAuditDetail(id);
  }
}
