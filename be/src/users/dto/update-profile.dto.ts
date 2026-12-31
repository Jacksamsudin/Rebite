import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 100, { message: 'Nama harus 2 sampai 100 karakter.' })
  nama?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{8,15}$/, {
    message: 'Nomor telepon harus 8 sampai 15 digit angka.',
  })
  telepon?: string;
}
