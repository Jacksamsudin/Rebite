import { ApiProperty } from '@nestjs/swagger';
import { CleanText } from '../../common/clean-text';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(150)
  @CleanText()
  @ApiProperty({ example: 'nama@example.com' })
  email: string;

  @IsString()
  @MinLength(1, { message: 'Password wajib diisi.' })
  @MaxLength(72)
  @ApiProperty({ format: 'password', writeOnly: true })
  password: string;
}
