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
  constructor(private readonly prisma: PrismaService) {}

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
      include: {
        items: {
          include: {
            product: { select: { namaToko: true, alamatToko: true } },
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }

    if (order.userId !== userId) {
      throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini');
    }

    // Tautan checkout lama boleh membuka tiket yang sudah ditukar.
    if (order.status === 'COMPLETED') {
      const used = await this.prisma.ticket.findUnique({ where: { orderId } });
      if (!used || used.status !== 'USED') {
        throw new NotFoundException('Tiket selesai tidak ditemukan');
      }
      return { ...used, order, qrCode: null };
    }

    if (order.status !== 'PAID') {
      throw new BadRequestException('Pesanan belum dibayar');
    }

    const kode = `RB-${randomUUID()}`;

    const ticket = await this.prisma.ticket.upsert({
      where: { orderId },
      update: { orderId },
      create: {
        orderId,
        kode,
        qrData: kode,
        status: 'ACTIVE',
      },
    });

    const qrCode =
      ticket.status === 'ACTIVE'
        ? await this.generateQRCode(ticket.qrData)
        : null;

    return {
      ...ticket,
      order,
      qrCode,
    };
  }

  async findTicketById(id: number, userId: number) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            items: {
              include: {
                product: { select: { namaToko: true, alamatToko: true } },
              },
            },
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

    const qrCode =
      ticket.status === 'ACTIVE'
        ? await this.generateQRCode(ticket.qrData)
        : null;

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

    // Satu transaksi agar dua pemindaian tidak bisa sama-sama berhasil.
    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.ticket.updateMany({
        where: { id: ticket.id, status: 'ACTIVE' },
        data: { status: 'USED' },
      });
      if (claimed.count !== 1)
        throw new ConflictException('Tiket sudah digunakan');

      const completed = await tx.order.updateMany({
        where: { id: ticket.orderId, status: 'PAID' },
        data: { status: 'COMPLETED' },
      });
      if (completed.count !== 1) {
        throw new ConflictException('Pesanan tidak dapat diselesaikan');
      }
      return {
        message: 'Tiket berhasil ditukarkan',
        ticketId: ticket.id,
        status: 'USED',
      };
    });
  }
}
