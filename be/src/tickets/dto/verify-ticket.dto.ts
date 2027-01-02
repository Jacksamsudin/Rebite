import { ApiProperty } from '@nestjs/swagger';
import { CleanText } from '../../common/clean-text';
import { IsString, IsNotEmpty, MaxLength, Matches } from 'class-validator';

export class VerifyTicketDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^RB-[A-Za-z0-9-]+$/)
  @MaxLength(100)
  @CleanText()
  @ApiProperty({})
  kode!: string;
}
