import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CheckoutDto } from './dto/checkout.dto';
import { BudgetRecommendationDto } from './dto/budget-recommendation.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  checkout(@Body() dto: CheckoutDto, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.checkout(dto, user.userId);
  }

  @Post('budget-recommendation')
  recommendByBudget(@Body() dto: BudgetRecommendationDto) {
    return this.ordersService.recommendByBudget(dto.budget);
  }
}
