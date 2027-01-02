import { AiClient, containsPrivateData } from '../common/ai-client';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';

const SERVICE_FEE = 1000;

@Injectable()
export class OrdersService {
  private ai: AiClient;
  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.ai = new AiClient(config);
  }

  async checkout(dto: CheckoutDto, userId: number) {
    return this.prisma.$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { id: true },
        });
        if (!user) throw new NotFoundException('Pengguna tidak ditemukan.');

        const product = await tx.product.findUnique({
          where: { id: dto.productId },
          select: {
            id: true,
            harga: true,
            nama: true,
            stok: true,
            isAvailable: true,
          },
        });
        if (!product || !product.isAvailable) {
          throw new NotFoundException('Produk tidak tersedia.');
        }
        if (dto.expectedPrice != null && product.harga !== dto.expectedPrice) {
          throw new BadRequestException('Harga berubah. Muat ulang checkout.');
        }
        if (product.harga * dto.quantity + SERVICE_FEE > 2147483647)
          throw new BadRequestException('Total terlalu besar.');
        if (product.stok < dto.quantity) {
          throw new BadRequestException('Stok produk tidak mencukupi.');
        }

        // Conditional decrement prevents two concurrent checkouts overselling stock.
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: product.id,
            stok: { gte: dto.quantity },
            isAvailable: true,
          },
          data: { stok: { decrement: dto.quantity } },
        });
        if (stockUpdate.count !== 1) {
          throw new BadRequestException(
            'Stok produk baru saja berubah. Coba lagi.',
          );
        }

        const subtotal = product.harga * dto.quantity;
        const discount =
          dto.promoCode?.trim().toUpperCase() === 'HEMAT10'
            ? Math.round(subtotal * 0.1)
            : 0;
        const order = await tx.order.create({
          data: {
            userId: user.id,
            totalHarga: subtotal + SERVICE_FEE - discount,
            // The current checkout flow treats a successful "Bayar Sekarang"
            // request as the payment confirmation; no external gateway is wired yet.
            status: 'PAID',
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
          },
          include: { items: true },
        });
        return { ...order, subtotal, serviceFee: SERVICE_FEE, discount };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async recommendByBudget(budget: number) {
    const availableBudget = budget - SERVICE_FEE;
    if (availableBudget <= 0) {
      return {
        source: 'fallback',
        budget,
        serviceFee: SERVICE_FEE,
        message: 'Budget belum cukup untuk biaya layanan.',
        recommendations: [],
      };
    }

    const products = await this.prisma.product.findMany({
      where: {
        isAvailable: true,
        stok: { gt: 0 },
        harga: { lte: availableBudget },
      },
      orderBy: [{ kategori: 'asc' }, { harga: 'asc' }],
      take: 30,
      select: {
        id: true,
        nama: true,
        deskripsi: true,
        harga: true,
        stok: true,
        kategori: true,
        gambar: true,
        namaToko: true,
      },
    });
    if (!products.length) {
      return {
        source: 'fallback',
        budget,
        serviceFee: SERVICE_FEE,
        message: 'Belum ada produk tersedia dalam budget ini.',
        recommendations: [],
      };
    }

    const fallback = {
      source: 'fallback',
      budget,
      serviceFee: SERVICE_FEE,
      message: 'Pilihan dari katalog sesuai anggaran (tanpa AI).',
      recommendations: products.slice(0, 5).map((product) => ({
        ...product,
        quantity: 1,
        estimatedTotal: product.harga + SERVICE_FEE,
        reason: 'Harga termasuk biaya layanan.',
      })),
    };
    const catalog = products.map(
      ({ id, nama, kategori, deskripsi, harga, stok }) => ({
        id,
        nama,
        kategori,
        deskripsi: deskripsi.slice(0, 200),
        harga,
        stok,
      }),
    );
    if (
      catalog.some((item) =>
        [item.nama, item.kategori, item.deskripsi].some(containsPrivateData),
      )
    )
      return fallback;

    let aiRecommendations: Array<{
      productId: number;
      quantity: number;
      reason: string;
    }>;
    try {
      const content = await this.ai.chat(
        'Pilih maksimal 5 rekomendasi beragam dari katalog ReBite. Setiap pilihan harus sesuai budget termasuk biaya layanan. Gunakan productId dari id katalog dan quantity bilangan bulat positif sesuai stok. Beri alasan singkat dalam bahasa Indonesia berdasarkan produk. Jawab hanya JSON berbentuk {"recommendations":[{"productId":1,"quantity":1,"reason":"..."}]}.',
        JSON.stringify({ budget, serviceFee: SERVICE_FEE, products: catalog }),
        { json: true },
      );
      const jsonContent = content
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      const parsed = JSON.parse(jsonContent);
      if (!Array.isArray(parsed.recommendations)) {
        throw new Error('AI response has an invalid format');
      }
      aiRecommendations = parsed.recommendations;
    } catch {
      return fallback;
    }

    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const recommendations = aiRecommendations
      .map((item) => {
        if (!item) return null;
        const product = productById.get(Number(item.productId));
        if (!product) return null;
        const maxQuantity = Math.min(
          product.stok,
          Math.floor(availableBudget / product.harga),
        );
        const quantity = Math.min(
          maxQuantity,
          Math.floor(Number(item.quantity)),
        );
        if (!Number.isInteger(quantity) || quantity < 1) return null;

        return {
          ...product,
          quantity,
          estimatedTotal: product.harga * quantity + SERVICE_FEE,
          reason:
            typeof item.reason === 'string' && item.reason.trim()
              ? item.reason.trim().slice(0, 240)
              : 'Pilihan ini sesuai dengan budget dan stok yang tersedia.',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .filter(
        (item, index, items) =>
          items.findIndex((candidate) => candidate.id === item.id) === index,
      )
      .slice(0, 5);

    if (!recommendations.length) return fallback;
    return {
      source: 'ai',
      budget,
      serviceFee: SERVICE_FEE,
      message: 'Rekomendasi AI disusun dari katalog dan stok yang tersedia.',
      recommendations,
    };
  }
}
