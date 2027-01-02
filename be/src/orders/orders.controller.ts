import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { CheckoutAuthGuard } from './checkout-auth.guard';
import type { CheckoutRequest } from './checkout-auth.guard';
import { CheckoutDto } from './dto/checkout.dto';
import { BudgetRecommendationDto } from './dto/budget-recommendation.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @ApiBearerAuth()
  @UseGuards(CheckoutAuthGuard)
  @Post('checkout')
  checkout(@Body() dto: CheckoutDto, @Req() request: CheckoutRequest) {
    return this.ordersService.checkout(dto, request.authenticatedUserId!);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Rekomendasi sesuai harga, stok, dan anggaran termasuk biaya layanan.',
    description:
      'source = ai untuk jawaban Groq atau fallback untuk hasil lokal.',
  })
  @Post('budget-recommendation')
  recommendByBudget(@Body() dto: BudgetRecommendationDto) {
    return this.ordersService.recommendByBudget(dto.budget);
  }
}
