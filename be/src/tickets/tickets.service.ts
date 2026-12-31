import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
    ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'node:crypto';
import * as QRCode from 'qrcode';

@Injectable()
export class TicketsService {
    constructor(private readonly prisma: PrismaService) { }

    async generateQRCode(kode: string): Promise<string> {
        return QRCode.toDataURL(kode, {
            width: 250,
            margin: 2,
            errorCorrectionLevel: 'M',
        });
    }

    async createTicket(orderId: number, userId: number) {
        const order = await this.prisma.order.findUnique({
            where: { id: orderId },
        });

        if (!order) {
            throw new NotFoundException('Pesanan tidak ditemukan');
        }

        if (order.userId !== userId) {
            throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini');
        }

        if (order.status !== 'PAID') {
            throw new BadRequestException('Pesanan belum dibayar');
        }

        const kode = `RB-${randomUUID()}`;

        const ticket = await this.prisma.ticket.upsert({
            where: { orderId },
            update: {},
            create: {
                orderId,
                kode,
                qrData: kode,
                status: 'ACTIVE',
            },
        });

        const qrCode = await this.generateQRCode(ticket.qrData);

        return {
            ...ticket,
            qrCode,
        };
    }

    async findTicketById(id: number, userId: number) {
        const ticket = await this.prisma.ticket.findUnique({
            where: { id },
            include: {
                order: {
                    include: {
                        items: true,
                    },
                },
            },
        });

        if (!ticket) {
            throw new NotFoundException('Tiket tidak ditemukan');
        }

        if (ticket.order.userId !== userId) {
            throw new ForbiddenException('Anda tidak memiliki akses ke tiket ini');
        }

        const qrCode = await this.generateQRCode(ticket.qrData);

        return {
            ...ticket,
            qrCode,
        };
    }

    async verifyTicket(kode: string) {
        const ticket = await this.prisma.ticket.findUnique({
            where: { kode },
        });

        if (!ticket) {
            throw new NotFoundException('Tiket tidak ditemukan');
        }

        if (ticket.status !== 'ACTIVE') {
            throw new ConflictException('Tiket sudah digunakan atau tidak aktif');
        }

        const result = await this.prisma.ticket.updateMany({
            where: {
                id: ticket.id,
                status: 'ACTIVE',
            },
            data: {
                status: 'USED',
            },
        });

        if (result.count === 0) {
            throw new ConflictException('Tiket sudah digunakan');
        }

        return {
            message: 'Tiket berhasil diverifikasi',
            ticketId: ticket.id,
            status: 'USED',
        };
    }
}