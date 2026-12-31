import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @Length(2, 100, { message: 'Nama harus 2 sampai 100 karakter.' })
  nama: string;

  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(150)
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password minimal 8 karakter.' })
  @MaxLength(72, { message: 'Password maksimal 72 karakter.' })
  password: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{8,15}$/, {
    message: 'Nomor telepon harus 8 sampai 15 digit angka.',
  })
  telepon?: string;
}
