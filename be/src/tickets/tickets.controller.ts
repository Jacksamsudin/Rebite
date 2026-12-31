import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    ParseIntPipe,
    UsePipes,
    ValidationPipe,
    UseGuards,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { VerifyTicketDto } from './dto/verify-ticket.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/current-user.decorator';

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

    @UseGuards(JwtAuthGuard)
    @Post()
    createTicket(
        @Body() dto: CreateTicketDto,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.ticketsService.createTicket(
            dto.orderId,
            user.userId,
        );
    }

    @UseGuards(JwtAuthGuard)
    @Get(':id')
    findTicketById(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.ticketsService.findTicketById(
            id,
            user.userId,
        );
    }

    @Post('test/verify')
    testVerify(@Body() dto: VerifyTicketDto) {
        return {
            message: 'Format kode tiket valid',
            kode: dto.kode,
        };
    }
}