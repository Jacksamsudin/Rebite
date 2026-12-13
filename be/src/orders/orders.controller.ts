import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { CheckoutAuthGuard } from './checkout-auth.guard';
import type { CheckoutRequest } from './checkout-auth.guard';
import { CheckoutDto } from './dto/checkout.dto';
import { BudgetRecommendationDto } from './dto/budget-recommendation.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(CheckoutAuthGuard)
  @Post('checkout')
  checkout(@Body() dto: CheckoutDto, @Req() request: CheckoutRequest) {
    return this.ordersService.checkout(dto, request.authenticatedUserId!);
  }

  @Post('budget-recommendation')
  recommendByBudget(@Body() dto: BudgetRecommendationDto) {
    return this.ordersService.recommendByBudget(dto.budget);
  }
}
