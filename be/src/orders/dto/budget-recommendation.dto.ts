import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';

export class BudgetRecommendationDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  budget: number;
}
