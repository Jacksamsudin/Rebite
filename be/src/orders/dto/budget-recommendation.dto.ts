import { ApiProperty } from '@nestjs/swagger';
import { Max } from 'class-validator';
import { IsInt, IsPositive } from 'class-validator';

export class BudgetRecommendationDto {
  @IsInt()
  @IsPositive()
  @Max(2147483647)
  @ApiProperty({})
  budget: number;
}
