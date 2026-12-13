import {
  BadRequestException,
  InternalServerErrorException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';

const SERVICE_FEE = 1000;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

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
          // Ticket generation belongs to the ticket feature owner.
        },
        include: { items: true },
      });
      return { ...order, subtotal, serviceFee: SERVICE_FEE, discount };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async recommendByBudget(budget: number) {
    const availableBudget = budget - SERVICE_FEE;
    if (availableBudget <= 0) {
      return {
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
        budget,
        serviceFee: SERVICE_FEE,
        message: 'Belum ada produk tersedia dalam budget ini.',
        recommendations: [],
      };
    }

    const apiKey = this.config.get<string>('AI_API_KEY');
    const apiUrl = this.config.get<string>('AI_API_URL');
    const model = this.config.get<string>('AI_MODEL');
    if (!apiKey || !apiUrl || !model) {
      throw new InternalServerErrorException(
        'Konfigurasi AI belum lengkap (AI_API_KEY, AI_API_URL, AI_MODEL).',
      );
    }

    let aiRecommendations: Array<{
      productId: number;
      quantity: number;
      reason: string;
    }>;
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'Kamu adalah asisten rekomendasi paket makanan ReBite. Gunakan hanya produk yang diberikan. Jangan mengarang produk, harga, atau stok. Jawab hanya dengan JSON valid.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                budget,
                serviceFee: SERVICE_FEE,
                instructions: [
                  'Pilih paling banyak 5 rekomendasi yang paling cocok dan bervariasi.',
                  'Total harga jumlah paket ditambah biaya layanan harus tidak melebihi budget.',
                  'Jumlah paket harus bilangan bulat positif dan tidak melebihi stok.',
                  'Berikan alasan singkat dalam bahasa Indonesia berdasarkan nama, kategori, dan deskripsi produk.',
                  'Keluarkan JSON dengan bentuk {"recommendations":[{"productId":1,"quantity":1,"reason":"..."}]}.',
                ],
                products,
              }),
            },
          ],
          temperature: 0.2,
          max_tokens: 700,
        }),
      });
      if (!response.ok) throw new Error('AI provider request failed');

      const result = await response.json();
      const content = result.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new Error('AI response is empty');
      }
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
      throw new ServiceUnavailableException(
        'Rekomendasi AI sedang tidak tersedia. Silakan coba lagi.',
      );
    }

    const productById = new Map(products.map((product) => [product.id, product]));
    const recommendations = aiRecommendations
      .map((item) => {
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

    return {
      budget,
      serviceFee: SERVICE_FEE,
      message: 'Rekomendasi AI disusun dari katalog dan stok yang tersedia.',
      recommendations,
    };
  }
}
