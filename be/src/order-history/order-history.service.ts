import { ConfigService } from '@nestjs/config';
import { AiClient } from '../common/ai-client';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FilterOrderHistoryDto } from './dto/filter-order-history.dto';

@Injectable()
export class OrderHistoryService {
  private ai: AiClient;
  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.ai = new AiClient(config);
  }

  async findAllByUser(userId: number, filterDto?: FilterOrderHistoryDto) {
    const whereClause: { userId: number; status?: string } = { userId };

    if (filterDto?.status) {
      whereClause.status = filterDto.status;
    }

    const orders = await this.prisma.order.findMany({
      where: whereClause,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: ((filterDto?.page ?? 1) - 1) * (filterDto?.limit ?? 20),
      take: (filterDto?.limit ?? 20) + 1,
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                nama: true,
                gambar: true,
                namaToko: true,
                alamatToko: true,
                kategori: true,
              },
            },
          },
        },
        ticket: { select: { id: true, status: true } },
      },
    });

    return {
      message: 'Berhasil mengambil riwayat pesanan',
      totalData: Math.min(orders.length, filterDto?.limit ?? 20),
      hasMore: orders.length > (filterDto?.limit ?? 20),
      data: orders.slice(0, filterDto?.limit ?? 20),
    };
  }

  async findOne(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId, userId },
      include: {
        user: {
          select: {
            id: true,
            nama: true,
            email: true,
            telepon: true,
          },
        },
        items: {
          include: {
            product: true,
          },
        },
        ticket: { select: { id: true, status: true } },
      },
    });

    if (!order) {
      throw new NotFoundException(
        `Pesanan dengan ID ${orderId} tidak ditemukan`,
      );
    }

    return {
      message: 'Berhasil mengambil detail pesanan',
      data: order,
    };
  }

  async cancelOrder(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId, userId },
    });

    if (!order) {
      throw new NotFoundException(
        `Pesanan dengan ID ${orderId} tidak ditemukan`,
      );
    }

    if (order.status !== 'PENDING') {
      throw new BadRequestException(
        `Pesanan dengan status ${order.status} tidak dapat dibatalkan`,
      );
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId, userId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });

    return {
      message: 'Pesanan berhasil dibatalkan',
      data: updatedOrder,
    };
  }

  async getAiFoodRescueSummary(userId: number) {
    const where = { userId, status: { in: ['PAID', 'COMPLETED'] } };
    const [orders, portions] = await Promise.all([
      this.prisma.order.aggregate({
        where,
        _count: true,
        _sum: { totalHarga: true },
      }),
      this.prisma.orderItem.aggregate({
        where: { order: where },
        _sum: { jumlah: true },
      }),
    ]);
    const totalOrders = orders._count;
    const totalPortions = portions._sum.jumlah ?? 0;
    const totalSpent = orders._sum.totalHarga ?? 0;
    const stats = { totalOrders, totalPortions, totalSpent };
    const fallback = {
      source: 'fallback',
      stats,
      message: 'Ringkasan berdasarkan data transaksi',
      aiSummary: totalOrders
        ? `Kamu telah menyelamatkan ${totalPortions} porsi melalui ${totalOrders} transaksi senilai Rp${totalSpent.toLocaleString('id-ID')}.`
        : 'Belum ada pesanan yang dibayar. Yuk mulai selamatkan makanan surplus pertamamu!',
    };
    if (!totalOrders) return fallback;
    try {
      const text = await this.ai.chat(
        'Tulis ringkasan Food Rescue ReBite dalam bahasa Indonesia yang ramah, maksimal dua kalimat. Sebutkan jumlah transaksi dan porsi makanan yang diselamatkan. Jangan mengarang nilai uang atau dampak lingkungan.',
        JSON.stringify({ totalOrders, totalPortions }),
        { scope: userId },
      );
      return {
        source: 'ai',
        message: 'Ringkasan AI Food Rescue berhasil dibuat',
        stats,
        aiSummary:
          text + ' Total belanja Rp' + totalSpent.toLocaleString('id-ID') + '.',
      };
    } catch {
      return fallback;
    }
  }
}
