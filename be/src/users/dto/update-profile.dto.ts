import { ApiPropertyOptional } from '@nestjs/swagger';
import { CleanText } from '../../common/clean-text';
import {
  IsEmail,
  ValidateIf,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateProfileDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(2, 100, { message: 'Nama harus 2 sampai 100 karakter.' })
  @CleanText()
  @ApiPropertyOptional({})
  nama?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(150)
  @CleanText()
  @ApiPropertyOptional({ example: 'nama@example.com' })
  email?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^(?:\d{8,15})?$/, {
    message: 'Nomor telepon harus 8 sampai 15 digit angka.',
  })
  @CleanText()
  @ApiPropertyOptional({})
  telepon?: string;
}
