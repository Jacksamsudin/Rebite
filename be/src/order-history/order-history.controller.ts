import { IdPipe } from '../common/id.pipe';
import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OrderHistoryService } from './order-history.service';
import { FilterOrderHistoryDto } from './dto/filter-order-history.dto';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('order-history')
export class OrderHistoryController {
  constructor(private readonly history: OrderHistoryService) {}

  @Get('me')
  mine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() filter: FilterOrderHistoryDto,
  ) {
    return this.history.findAllByUser(user.userId, filter);
  }

  @ApiOperation({
    summary:
      'Dampak pesanan PAID dan COMPLETED akun aktif. Hanya jumlah transaksi dan porsi dikirim ke Groq.',
    description:
      'source = ai untuk jawaban Groq atau fallback untuk hasil lokal.',
  })
  @Get('me/ai-summary')
  summary(@CurrentUser() user: AuthenticatedUser) {
    return this.history.getAiFoodRescueSummary(user.userId);
  }

  // Kompatibilitas dengan URL lama, tanpa mempercayai ID dari klien.
  @Get('user/:userId')
  findAllByUser(
    @Param('userId', IdPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
    @Query() filter: FilterOrderHistoryDto,
  ) {
    if (id !== user.userId) throw new ForbiddenException();
    return this.mine(user, filter);
  }

  @Get('user/:userId/ai-summary')
  getAiFoodRescueSummary(
    @Param('userId', IdPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (id !== user.userId) throw new ForbiddenException();
    return this.summary(user);
  }

  @Get(':id')
  findOne(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.history.findOne(id, user.userId);
  }

  @Patch(':id/cancel')
  cancelOrder(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.history.cancelOrder(id, user.userId);
  }
}
