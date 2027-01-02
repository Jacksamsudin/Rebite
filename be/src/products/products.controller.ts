import { IdPipe } from '../common/id.pipe';
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Delete,
  Query,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProductDto, UpdateProductDto, ProductQuery } from './dto/product.dto';
import { ProductsService } from './products.service';

function AdminProduct(summary: string) {
  return applyDecorators(
    ApiOperation({ summary }),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'JWT tidak ada atau tidak valid.' }),
    ApiForbiddenResponse({ description: 'Khusus admin katalog.' }),
    UseGuards(JwtAuthGuard, AdminGuard),
  );
}

@ApiTags('Produk')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @ApiOperation({ summary: 'Daftar produk aktif dengan filter dan pagination' })
  @ApiOkResponse({ description: 'Daftar produk aktif.' })
  @Get()
  getAllProducts(@Query() query: ProductQuery) {
    return this.productsService.getAllProducts(query);
  }

  @ApiOperation({ summary: 'Detail produk aktif' })
  @ApiNotFoundResponse({ description: 'Produk tidak ditemukan atau nonaktif.' })
  @ApiOkResponse({ description: 'Data produk aktif.' })
  @Get(':id')
  getProductById(@Param('id', IdPipe) id: number) {
    return this.productsService.getProductById(id);
  }

  @AdminProduct('Tambah produk (admin)')
  @ApiCreatedResponse({ description: 'Produk berhasil dibuat.' })
  @Post()
  create(@Body() dto: ProductDto) {
    return this.productsService.create(dto);
  }

  @AdminProduct('Ubah produk aktif (admin)')
  @ApiOkResponse({ description: 'Produk berhasil diperbarui.' })
  @ApiNotFoundResponse({ description: 'Produk tidak tersedia.' })
  @Patch(':id')
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @AdminProduct('Nonaktifkan produk tanpa menghapus riwayat (admin)')
  @ApiOkResponse({
    description: 'Produk nonaktif dengan isAvailable bernilai false.',
  })
  @ApiNotFoundResponse({ description: 'Produk tidak tersedia.' })
  @Delete(':id')
  remove(@Param('id', IdPipe) id: number) {
    return this.productsService.remove(id);
  }
}
