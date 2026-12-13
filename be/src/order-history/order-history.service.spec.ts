import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrderHistoryService } from './order-history.service';
import { PrismaService } from '../prisma/prisma.service';

describe('OrderHistoryService', () => {
    let service: OrderHistoryService;

    const mockPrismaService = {
        order: {
            findMany: jest.fn(),
            findUnique: jest.fn(),
            update: jest.fn(),
        },
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                OrderHistoryService,
                {
                    provide: PrismaService,
                    useValue: mockPrismaService,
                },
            ],
        }).compile();

        service = module.get<OrderHistoryService>(OrderHistoryService);
        jest.clearAllMocks();
    });

    it('harus mengembalikan daftar riwayat pesanan milik user', async () => {
        const mockOrders = [
            { id: 1, userId: 1, totalHarga: 18000, status: 'COMPLETED', items: [] },
        ];
        mockPrismaService.order.findMany.mockResolvedValue(mockOrders);

        const result = await service.findAllByUser(1, { status: 'COMPLETED' });

        expect(result.totalData).toBe(1);
        expect(result.data).toEqual(mockOrders);
        expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { userId: 1, status: 'COMPLETED' },
            }),
        );
    });

    it('harus melempar NotFoundException jika detail pesanan tidak ditemukan', async () => {
        mockPrismaService.order.findUnique.mockResolvedValue(null);

        await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('harus berhasil membatalkan pesanan berstatus PENDING', async () => {
        mockPrismaService.order.findUnique.mockResolvedValue({
            id: 1,
            status: 'PENDING',
        });
        mockPrismaService.order.update.mockResolvedValue({
            id: 1,
            status: 'CANCELLED',
        });

        const result = await service.cancelOrder(1);

        expect(result.data.status).toBe('CANCELLED');
    });

    it('harus melempar BadRequestException jika membatalkan pesanan yang sudah COMPLETED', async () => {
        mockPrismaService.order.findUnique.mockResolvedValue({
            id: 1,
            status: 'COMPLETED',
        });

        await expect(service.cancelOrder(1)).rejects.toThrow(BadRequestException);
    });
});