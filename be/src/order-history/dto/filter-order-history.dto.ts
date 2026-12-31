import { IsIn, IsOptional, IsString } from 'class-validator';

export class FilterOrderHistoryDto {
  @IsOptional()
  @IsString()
  @IsIn(['PENDING', 'PAID', 'COMPLETED', 'CANCELLED'], {
    message: 'Status harus berupa PENDING, PAID, COMPLETED, atau CANCELLED',
  })
  status?: string;
}