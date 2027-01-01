import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';

import { AiService } from './ai.service';
import { FoodInformationDto } from '../products/dto/food-information.dto';

@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,

  ) { }
  @Get('recommendations')
  async getRecommendations() {
    return this.aiService.getRecommendations();
  }
  @Post('foods/:id/information')
  async getFoodInformation(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: FoodInformationDto,
  ) {
    return this.aiService.getFoodInformation(id, dto);
  }
}