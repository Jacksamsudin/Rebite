import { ProductDto, UpdateProductDto, ProductQuery } from './dto/product.dto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: ProductDto) {
    return this.prisma.product.create({ data });
  }

  update(id: number, data: UpdateProductDto) {
    if (!Object.keys(data).length)
      throw new BadRequestException('Isi perubahan produk.');
    return this.prisma.product.update({
      where: { id, isAvailable: true },
      data,
    });
  }

  remove(id: number) {
    return this.prisma.product.update({
      where: { id, isAvailable: true },
      data: { isAvailable: false },
    });
  }

  async getAllProducts({
    page = 1,
    limit = 20,
    search,
    kategori,
  }: ProductQuery = {}) {
    return this.prisma.product.findMany({
      where: {
        isAvailable: true,
        ...(kategori ? { kategori } : {}),
        ...(search ? { nama: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        nama: true,
        deskripsi: true,
        harga: true,
        hargaNormal: true,
        stok: true,
        kategori: true,
        gambar: true,
        namaToko: true,
        alamatToko: true,
        isAvailable: true,
      },
    });
  }

  // Mengambil detail makanan berdasarkan ID
  async getProductById(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Makanan tidak ditemukan');
    }

    if (!product.isAvailable) {
      throw new NotFoundException('Makanan sudah tidak tersedia');
    }

    return {
      id: product.id,
      nama: product.nama,
      deskripsi: product.deskripsi,
      harga: product.harga,
      hargaNormal: product.hargaNormal,
      stok: product.stok,
      kategori: product.kategori,
      gambar: product.gambar,
      namaToko: product.namaToko,
      alamatToko: product.alamatToko,
      isAvailable: product.isAvailable,
    };
  }
}
