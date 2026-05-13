import { Controller, Post, Body, Req, UseGuards, Get } from '@nestjs/common';
import { ReturnsService } from './returns.service';
import { AuthGuard } from '../auth/auth.guard';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';

@Controller('returns')
@UseGuards(AuthGuard)
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Post()
  create(@Body() createCreditNoteDto: CreateCreditNoteDto, @Req() req: any) {
    const userId = req.user.id;
    return this.returnsService.createCreditNote(createCreditNoteDto, userId);
  }

  @Get()
  findAll() {
    return this.returnsService.getCreditNotes();
  }
}
