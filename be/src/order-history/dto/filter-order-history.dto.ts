import { ApiPropertyOptional } from '@nestjs/swagger';
import { CleanText } from '../../common/clean-text';
import { IsIn, IsOptional, IsString } from 'class-validator';

import { PageDto } from '../../common/page.dto';
export class FilterOrderHistoryDto extends PageDto {
  @IsOptional()
  @IsString()
  @IsIn(['PENDING', 'PAID', 'COMPLETED', 'CANCELLED'], {
    message: 'Status harus berupa PENDING, PAID, COMPLETED, atau CANCELLED',
  })
  @CleanText()
  @ApiPropertyOptional({ enum: ['PENDING', 'PAID', 'COMPLETED', 'CANCELLED'] })
  status?: string;
}
