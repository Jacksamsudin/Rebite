import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class FoodInformationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  question: string;
}