
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Mengambil seluruh daftar makanan untuk Beranda
    async getProductsForRecommendation() {
    return this.prisma.product.findMany({
      where: {
        isAvailable: true,
        stok: {
          gt: 0,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        nama: true,
        deskripsi: true,
        harga: true,
        hargaNormal: true,
        stok: true,
        kategori: true,
        namaToko: true,
      },
    });
  }
  async getAllProducts() {
    return this.prisma.product.findMany({
      where: {
        isAvailable: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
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
      throw new NotFoundException(
        'Makanan sudah tidak tersedia',
      );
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
