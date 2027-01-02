import { Test, TestingModule } from '@nestjs/testing';
import {
    NotFoundException,
    BadRequestException,
    ConflictException,
    ForbiddenException,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { PrismaService } from '../prisma/prisma.service';

describe('TicketsService', () => {
    let service: TicketsService;

    const userId = 1;

    const mockPrisma = {
        $transaction: jest.fn(),
        order: {
            updateMany: jest.fn(),
            findUnique: jest.fn(),
        },
        ticket: {
            findUnique: jest.fn(),
            upsert: jest.fn(),
            updateMany: jest.fn(),
        },
    };

    beforeEach(async () => {
        jest.resetAllMocks();
        mockPrisma.$transaction.mockImplementation(callback => callback(mockPrisma));
        mockPrisma.order.updateMany.mockResolvedValue({count:1});

        const module: TestingModule =
            await Test.createTestingModule({
                providers: [
                    TicketsService,
                    {
                        provide: PrismaService,
                        useValue: mockPrisma,
                    },
                ],
            }).compile();

        service = module.get<TicketsService>(TicketsService);
    });

    it('service berhasil dibuat', () => {
        expect(service).toBeDefined();
    });

    it('berhasil menghasilkan QR Code', async () => {
        const result = await service.generateQRCode('RB-TEST-001');

        expect(result).toMatch(/^data:image\/png;base64,/);
    });

    it('menolak pembuatan tiket jika pesanan tidak ditemukan', async () => {
        mockPrisma.order.findUnique.mockResolvedValue(null);

        await expect(service.createTicket(1, userId))
            .rejects.toThrow(NotFoundException);

        expect(mockPrisma.ticket.upsert).not.toHaveBeenCalled();
    });

    it('menolak pesanan yang bukan milik pengguna', async () => {
        mockPrisma.order.findUnique.mockResolvedValue({
            id: 1,
            userId: 2,
            status: 'PAID',
        });

        await expect(service.createTicket(1, userId))
            .rejects.toThrow(ForbiddenException);

        expect(mockPrisma.ticket.upsert).not.toHaveBeenCalled();
    });

    it('menolak pesanan yang belum dibayar', async () => {
        mockPrisma.order.findUnique.mockResolvedValue({
            id: 1,
            userId: 1,
            status: 'PENDING',
        });

        await expect(service.createTicket(1, userId))
            .rejects.toThrow(BadRequestException);

        expect(mockPrisma.ticket.upsert).not.toHaveBeenCalled();
    });

    it('membuka tiket selesai tanpa membuat QR atau tiket baru', async () => {
        mockPrisma.order.findUnique.mockResolvedValue({id: 1, userId, status: 'COMPLETED'});
        mockPrisma.ticket.findUnique.mockResolvedValue({id: 2, orderId: 1, status: 'USED'});
        const ticket = await service.createTicket(1, userId);
        expect(ticket.qrCode).toBeNull();
        expect(mockPrisma.ticket.upsert).not.toHaveBeenCalled();
    });

    it('berhasil membuat tiket untuk pesanan yang sudah dibayar', async () => {
        mockPrisma.order.findUnique.mockResolvedValue({
            id: 1,
            userId: 1,
            status: 'PAID',
        });

        mockPrisma.ticket.upsert.mockResolvedValue({
            id: 1,
            orderId: 1,
            kode: 'RB-TEST-001',
            qrData: 'RB-TEST-001',
            status: 'ACTIVE',
        });

        const result = await service.createTicket(1, userId);

        expect(result.status).toBe('ACTIVE');
        expect(result.qrCode).toMatch(/^data:image\/png;base64,/);
    });

    it('menolak pencarian tiket yang tidak ditemukan', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue(null);

        await expect(service.findTicketById(1, userId))
            .rejects.toThrow(NotFoundException);
    });

    it('menolak akses tiket milik pengguna lain', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue({
            id: 1,
            order: {
            updateMany: jest.fn(),
                userId: 2,
            },
        });

        await expect(service.findTicketById(1, userId))
            .rejects.toThrow(ForbiddenException);
    });

    it('berhasil mengambil detail tiket', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue({
            id: 1,
            kode: 'RB-TEST-001',
            qrData: 'RB-TEST-001',
            status: 'ACTIVE',
            order: {
            updateMany: jest.fn(),
                id: 1,
                userId: 1,
                items: [],
            },
        });

        const result = await service.findTicketById(1, userId);

        expect(result.id).toBe(1);
        expect(result.qrCode).toMatch(/^data:image\/png;base64,/);
    });

    it('berhasil memverifikasi tiket aktif', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue({
            id: 1,
            orderId: 7,
            status: 'ACTIVE',
        });

        mockPrisma.ticket.updateMany.mockResolvedValue({
            count: 1,
        });

        const result = await service.verifyTicket('RB-TEST-001');

        expect(result.status).toBe('USED');
        expect(mockPrisma.order.updateMany).toHaveBeenCalledWith({
            where: {id:7,status:'PAID'},data:{status:'COMPLETED'},
        });
        expect(mockPrisma.ticket.updateMany).toHaveBeenCalledWith({
            where: {
                id: 1,
                status: 'ACTIVE',
            },
            data: {
                status: 'USED',
            },
        });
    });

    it('menolak penukaran jika pesanan tidak lagi dibayar', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue({id:1,orderId:7,status:'ACTIVE'});
        mockPrisma.ticket.updateMany.mockResolvedValue({count:1});
        mockPrisma.order.updateMany.mockResolvedValue({count:0});
        await expect(service.verifyTicket('RB-TEST-001')).rejects.toThrow(ConflictException);
    });

    it('menolak verifikasi tiket yang sudah digunakan', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue({
            id: 1,
            status: 'USED',
        });

        await expect(service.verifyTicket('RB-TEST-001'))
            .rejects.toThrow(ConflictException);

        expect(mockPrisma.ticket.updateMany).not.toHaveBeenCalled();
    });

    it('menolak verifikasi tiket yang tidak ditemukan', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue(null);

        await expect(service.verifyTicket('RB-TEST-001'))
            .rejects.toThrow(NotFoundException);
    });

    it('menolak verifikasi jika tiket sudah diklaim request lain', async () => {
        mockPrisma.ticket.findUnique.mockResolvedValue({
            id: 1,
            orderId: 7,
            status: 'ACTIVE',
        });

        mockPrisma.ticket.updateMany.mockResolvedValue({
            count: 0,
        });

        await expect(service.verifyTicket('RB-TEST-001'))
            .rejects.toThrow(ConflictException);
    });
});