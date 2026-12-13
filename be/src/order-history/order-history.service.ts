import { BadRequestException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FilterOrderHistoryDto } from './dto/filter-order-history.dto';

@Injectable()
export class OrderHistoryService {
    constructor(private readonly prisma: PrismaService) { }

    async findAllByUser(userId: number, filterDto?: FilterOrderHistoryDto) {
        const whereClause: { userId: number; status?: string } = { userId };

        if (filterDto?.status) {
            whereClause.status = filterDto.status;
        }

        const orders = await this.prisma.order.findMany({
            where: whereClause,
            orderBy: { createdAt: 'desc' },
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
                ticket: true,
            },
        });

        return {
            message: 'Berhasil mengambil riwayat pesanan',
            totalData: orders.length,
            data: orders,
        };
    }

    async findOne(orderId: number) {
        const order = await this.prisma.order.findUnique({
            where: { id: orderId },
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
                ticket: true,
            },
        });

        if (!order) {
            throw new NotFoundException(`Pesanan dengan ID ${orderId} tidak ditemukan`);
        }

        return {
            message: 'Berhasil mengambil detail pesanan',
            data: order,
        };
    }

    async cancelOrder(orderId: number) {
        const order = await this.prisma.order.findUnique({
            where: { id: orderId },
        });

        if (!order) {
            throw new NotFoundException(`Pesanan dengan ID ${orderId} tidak ditemukan`);
        }

        if (order.status !== 'PENDING') {
            throw new BadRequestException(
                `Pesanan dengan status ${order.status} tidak dapat dibatalkan`,
            );
        }

        const updatedOrder = await this.prisma.order.update({
            where: { id: orderId },
            data: { status: 'CANCELLED' },
        });

        return {
            message: 'Pesanan berhasil dibatalkan',
            data: updatedOrder,
        };
    }

    async getAiFoodRescueSummary(userId: number) {
        const orders = await this.prisma.order.findMany({
            where: {
                userId,
                status: { not: 'CANCELLED' },
            },
            include: {
                items: true,
            },
        });

        const totalOrders = orders.length;
        const totalPortions = orders.reduce(
            (sum, order) =>
                sum + order.items.reduce((itemSum, item) => itemSum + item.jumlah, 0),
            0,
        );
        const totalSpent = orders.reduce((sum, order) => sum + order.totalHarga, 0);

        if (totalOrders === 0) {
            return {
                message: 'Belum ada riwayat pesanan untuk dianalisis',
                stats: { totalOrders: 0, totalPortions: 0, totalSpent: 0 },
                aiSummary:
                    'Kamu belum memiliki riwayat penyelamatan makanan. Yuk mulai selamatkan makanan surplus pertamamu di ReBite!',
            };
        }

        const itemNames = orders
            .flatMap((o) => o.items.map((i) => `${i.namaProduk} (${i.jumlah}x)`))
            .join(', ');

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return {
                message: 'Ringkasan riwayat pesanan berhasil dibuat (mode fallback)',
                stats: { totalOrders, totalPortions, totalSpent },
                aiSummary: `Keren! Kamu sudah menyelesaikan ${totalOrders} transaksi dan menyelamatkan ${totalPortions} porsi makanan (${itemNames}) dengan total transaksi Rp${totalSpent.toLocaleString('id-ID')}.`,
            };
        }

        const prompt = `Kamu adalah asisten aplikasi Food Rescue bernama ReBite. Buat ringkasan singkat (maksimal 3 kalimat, ramah, bahasa Indonesia) tentang kontribusi pengguna dalam mengurangi limbah makanan berdasarkan data berikut: Total transaksi: ${totalOrders}, Total porsi diselamatkan: ${totalPortions}, Total belanja: Rp${totalSpent}, Makanan yang dibeli: ${itemNames}.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                }),
            },
        );

        const result = await response.json();
        const aiText =
            result?.candidates?.[0]?.content?.parts?.[0]?.text ||
            `Kamu telah menyelamatkan ${totalPortions} porsi makanan melalui ${totalOrders} pesanan di ReBite!`;

        return {
            message: 'Ringkasan AI Food Rescue berhasil dibuat',
            stats: { totalOrders, totalPortions, totalSpent },
            aiSummary: aiText.trim(),
        };
    }
}