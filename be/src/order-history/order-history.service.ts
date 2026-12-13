import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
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
}