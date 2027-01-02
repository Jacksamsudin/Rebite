import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/current-user.decorator';
import { IdPipe } from '../common/id.pipe';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Body, Controller, Param, Post } from '@nestjs/common';

import { AiService } from './ai.service';
import { FoodInformationDto } from '../products/dto/food-information.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Informasi produk dari katalog. Hindari data pribadi dalam pertanyaan.',
    description:
      'source = ai untuk jawaban Groq atau fallback untuk hasil lokal.',
  })
  @Post('foods/:id/information')
  async getFoodInformation(
    @Param('id', IdPipe) id: number,
    @Body() dto: FoodInformationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.aiService.getFoodInformation(id, dto, user.userId);
  }
}
