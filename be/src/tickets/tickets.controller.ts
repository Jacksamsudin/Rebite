import {
  Controller,
 Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { VerifyTicketDto } from './dto/verify-ticket.dto';

@Controller('tickets')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get('health')
  checkHealth() {
    return {
      message: 'Tickets API is running',
    };
  }

  @Post()
  createTicket(@Body() dto: CreateTicketDto) {
    return this.ticketsService.createTicket(dto.orderId);
  }

  @Get(':id')
  findTicketById(@Param('id', ParseIntPipe) id: number) {
    return this.ticketsService.findTicketById(id);
  }

  @Post('test/verify')
  testVerify(@Body() dto: VerifyTicketDto) {
    return {
      message: 'Format kode tiket valid',
      kode: dto.kode,
    };
  }
}