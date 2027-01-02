import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrderHistoryService } from './order-history.service';
import { PrismaService } from '../prisma/prisma.service';

describe('OrderHistoryService', () => {
  const config = { get: jest.fn() };
  let service: OrderHistoryService;

  const mockPrismaService = {
    orderItem: { aggregate: jest.fn() },
    order: {
      aggregate: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderHistoryService,
        { provide: ConfigService, useValue: config },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OrderHistoryService>(OrderHistoryService);
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    config.get.mockReset();
  });
  function mockStats() {
    mockPrismaService.order.aggregate.mockResolvedValue({
      _count: 2,
      _sum: { totalHarga: 35000 },
    });
    mockPrismaService.orderItem.aggregate.mockResolvedValue({
      _sum: { jumlah: 4 },
    });
  }
  it('menggunakan statistik transaksi ketika Groq tidak aktif', async () => {
    mockStats();
    const result = await service.getAiFoodRescueSummary(9);
    expect(result).toMatchObject({
      source: 'fallback',
      stats: { totalOrders: 2, totalSpent: 35000, totalPortions: 4 },
    });
    const where = { userId: 9, status: { in: ['PAID', 'COMPLETED'] } };
    expect(mockPrismaService.order.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
    expect(mockPrismaService.orderItem.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { order: where } }),
    );
  });
  it('membatasi data Groq dan memisahkan cache per pengguna', async () => {
    mockStats();
    config.get.mockImplementation((key: string) =>
      key === 'GROQ_API_URL'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'test',
    );
    const spy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        Response.json({ choices: [{ message: { content: 'Empat porsi!' } }] }),
      );
    const result = await service.getAiFoodRescueSummary(9);
    expect(result.source).toBe('ai');
    expect(result.aiSummary).toContain('35.000');
    await service.getAiFoodRescueSummary(9);
    await service.getAiFoodRescueSummary(8);
    expect(spy).toHaveBeenCalledTimes(2);
    const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
    expect(JSON.parse(body.messages[1].content)).toEqual({
      totalOrders: 2,
      totalPortions: 4,
    });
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

    await expect(service.findOne(999, 3)).rejects.toThrow(NotFoundException);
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

    const result = await service.cancelOrder(1, 3);

    expect(result.data.status).toBe('CANCELLED');
  });

  it('harus melempar BadRequestException jika membatalkan pesanan yang sudah COMPLETED', async () => {
    mockPrismaService.order.findUnique.mockResolvedValue({
      id: 1,
      status: 'COMPLETED',
    });

    await expect(service.cancelOrder(1, 3)).rejects.toThrow(
      BadRequestException,
    );
  });
});
