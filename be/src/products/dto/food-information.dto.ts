import { ApiProperty } from '@nestjs/swagger';
import { CleanText } from '../../common/clean-text';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class FoodInformationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  @CleanText()
  @ApiProperty({ example: 'Apa isi paket ini?' })
  question: string;
}
