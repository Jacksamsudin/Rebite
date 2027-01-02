import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CleanText } from '../../common/clean-text';
import { PartialType } from '@nestjs/swagger';
import {
  IsInt,
  IsString,
  Length,
  Min,
  Max,
  MaxLength,
  Matches,
  ValidateIf,
} from 'class-validator';

import { PageDto } from '../../common/page.dto';
export class ProductQuery extends PageDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(100)
  @CleanText()
  @ApiPropertyOptional()
  search?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(60)
  @CleanText()
  @ApiPropertyOptional()
  kategori?: string;
}
export class ProductDto {
  @IsString()
  @Length(1, 100)
  @CleanText()
  @ApiProperty({ example: 'Paket Roti Uji' })
  nama: string;

  @IsString()
  @Length(1, 60)
  @CleanText()
  @ApiProperty({ example: 'Roti & Kue' })
  kategori: string;

  @IsInt()
  @Min(1)
  @Max(2147482647)
  @ApiProperty({ example: 12000 })
  harga: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  @ApiPropertyOptional({ example: 18000 })
  hargaNormal?: number;

  @IsInt()
  @Min(0)
  @Max(1000000)
  @ApiProperty({ example: 8 })
  stok: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1500)
  @CleanText()
  @ApiPropertyOptional({ example: 'Roti isi pisang dengan kayu manis.' })
  deskripsi?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  @Matches(/^(?:https:\/\/|\/(?!\/)|$)/)
  @CleanText()
  @ApiPropertyOptional({ example: '' })
  gambar?: string;

  @IsString()
  @Length(1, 120)
  @CleanText()
  @ApiProperty({ example: 'Dapur Uji' })
  namaToko: string;

  @IsString()
  @Length(1, 300)
  @CleanText()
  @ApiProperty({ example: 'Bandung' })
  alamatToko: string;
}
export class UpdateProductDto extends PartialType(ProductDto, {
  skipNullProperties: false,
}) {}
