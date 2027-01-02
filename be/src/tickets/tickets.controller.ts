import { IdPipe } from '../common/id.pipe';
import { AdminGuard } from '../auth/admin.guard';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiConflictResponse,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { VerifyTicketDto } from './dto/verify-ticket.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/current-user.decorator';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get('health')
  checkHealth() {
    return {
      message: 'Tickets API is running',
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post()
  createTicket(
    @Body() dto: CreateTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.createTicket(dto.orderId, user.userId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findTicketById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.findTicketById(id, user.userId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Tukarkan tiket aktif dan selesaikan pesanan (admin)',
  })
  @ApiUnauthorizedResponse({ description: 'JWT tidak valid.' })
  @ApiForbiddenResponse({ description: 'Hanya admin dapat menukarkan tiket.' })
  @ApiConflictResponse({
    description: 'Tiket tidak aktif atau pesanan tidak dapat diselesaikan.',
  })
  @ApiOkResponse({ description: 'Tiket USED dan pesanan COMPLETED.' })
  @ApiNotFoundResponse({ description: 'Kode tiket tidak ditemukan.' })
  @Post('verify')
  @HttpCode(200)
  verifyTicket(@Body() dto: VerifyTicketDto) {
    return this.ticketsService.verifyTicket(dto.kode);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Uji format kode saja, tanpa penukaran' })
  @Post('test/verify')
  testVerify(@Body() dto: VerifyTicketDto) {
    return {
      message: 'Format kode tiket valid',
      kode: dto.kode,
    };
  }
}
