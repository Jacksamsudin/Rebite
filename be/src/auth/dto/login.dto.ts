import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(150)
  email: string;

  @IsString()
  @MinLength(1, { message: 'Password wajib diisi.' })
  @MaxLength(72)
  password: string;
}
