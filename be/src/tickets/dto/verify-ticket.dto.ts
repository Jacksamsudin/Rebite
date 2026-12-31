import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

export class VerifyTicketDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  kode!: string;
}