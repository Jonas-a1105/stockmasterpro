import { Controller, Get, Post, Body, Param, ParseIntPipe } from '@nestjs/common';
import { PayrollService } from './payroll.service';

@Controller('payroll')
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @Get('employees')
  getEmployees() {
    return this.payrollService.getEmployees();
  }

  @Get('stats/:userId')
  getEmployeeStats(@Param('userId', ParseIntPipe) userId: number) {
    return this.payrollService.getEmployeeStats(userId);
  }

  @Post('payment')
  recordPayment(@Body() data: any) {
    return this.payrollService.recordPayment(data);
  }
}
