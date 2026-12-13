import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';

const SERVICE_FEE = 1000;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async checkout(dto: CheckoutDto, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) throw new NotFoundException('Pengguna tidak ditemukan.');

      const product = await tx.product.findUnique({
        where: { id: dto.productId },
      });
      if (!product || !product.isAvailable) {
        throw new NotFoundException('Produk tidak tersedia.');
      }
      if (product.stok < dto.quantity) {
        throw new BadRequestException('Stok produk tidak mencukupi.');
      }

      // Conditional decrement prevents two concurrent checkouts overselling stock.
      const stockUpdate = await tx.product.updateMany({
        where: { id: product.id, stok: { gte: dto.quantity }, isAvailable: true },
        data: { stok: { decrement: dto.quantity } },
      });
      if (stockUpdate.count !== 1) {
        throw new BadRequestException('Stok produk baru saja berubah. Coba lagi.');
      }

      const subtotal = product.harga * dto.quantity;
      const discount = dto.promoCode?.trim().toUpperCase() === 'HEMAT10'
        ? Math.round(subtotal * 0.1)
        : 0;
      const order = await tx.order.create({
        data: {
          userId: user.id,
          totalHarga: subtotal + SERVICE_FEE - discount,
          metodeBayar: dto.paymentMethod,
          items: {
            create: {
              productId: product.id,
              namaProduk: product.nama,
              jumlah: dto.quantity,
              hargaSatuan: product.harga,
              subtotal,
            },
          },
          // Ticket generation belongs to the ticket feature owner.
        },
        include: { items: true },
      });
      return { ...order, subtotal, serviceFee: SERVICE_FEE, discount };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async recommendByBudget(budget: number) {
    const products = await this.prisma.product.findMany({
      where: { isAvailable: true, stok: { gt: 0 }, harga: { lte: budget } },
      orderBy: [{ harga: 'asc' }, { nama: 'asc' }],
      take: 30,
      select: { id: true, nama: true, deskripsi: true, harga: true, stok: true, kategori: true, gambar: true, namaToko: true },
    });
    if (!products.length) {
      return { budget, message: 'Belum ada produk tersedia dalam budget ini.', recommendations: [] };
    }
    return {
      budget,
      message: `Berikut pilihan makanan yang sesuai dengan budget Rp${budget.toLocaleString('id-ID')}.`,
      recommendations: products.map((product) => ({
        ...product,
        affordableQuantity: Math.min(product.stok, Math.floor(budget / product.harga)),
        estimatedTotal: product.harga * Math.min(product.stok, Math.floor(budget / product.harga)),
      })),
    };
  }
}
