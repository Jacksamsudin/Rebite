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
    stok: product.stok,
    kategori: product.kategori,
    gambar: product.gambar,
    penjual: product.namaToko,
    alamatToko: product.alamatToko,
    isAvailable: product.isAvailable,
  };
}
}
