import {
    Controller,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Query,
    UsePipes,
    ValidationPipe,
} from '@nestjs/common';
import { OrderHistoryService } from './order-history.service';
import { FilterOrderHistoryDto } from './dto/filter-order-history.dto';

@Controller('order-history')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class OrderHistoryController {
    constructor(private readonly orderHistoryService: OrderHistoryService) { }

    @Get('user/:userId')
    findAllByUser(
        @Param('userId', ParseIntPipe) userId: number,
        @Query() filterDto: FilterOrderHistoryDto,
    ) {
        return this.orderHistoryService.findAllByUser(userId, filterDto);
    }

    @Get('user/:userId/ai-summary')
    getAiFoodRescueSummary(@Param('userId', ParseIntPipe) userId: number) {
        return this.orderHistoryService.getAiFoodRescueSummary(userId);
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.orderHistoryService.findOne(id);
    }

    @Patch(':id/cancel')
    cancelOrder(@Param('id', ParseIntPipe) id: number) {
        return this.orderHistoryService.cancelOrder(id);
    }
}