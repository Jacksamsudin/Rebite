import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Max } from 'class-validator';
import { CleanText } from '../../common/clean-text';
import { IsIn } from 'class-validator';
import {
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CheckoutDto {
  @IsInt()
  @IsPositive()
  @Max(2147483647)
  @ApiProperty({})
  productId: number;

  @IsInt()
  @IsPositive()
  @Max(2147483647)
  @ApiProperty({})
  quantity: number;

  @IsString()
  @MaxLength(40)
  @IsIn(['ewallet', 'card'])
  @CleanText()
  @ApiProperty({ enum: ['ewallet', 'card'] })
  paymentMethod: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  @CleanText()
  @ApiPropertyOptional({})
  promoCode?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  @Max(2147483647)
  @ApiPropertyOptional({})
  expectedPrice?: number;
}
