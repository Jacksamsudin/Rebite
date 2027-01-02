import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const product = {
    id: 7,
    nama: 'Paket Sayur',
    deskripsi: 'Menu sayur hari ini',
    harga: 10000,
    stok: 5,
    kategori: 'Makanan',
    gambar: '/sayur.png',
    namaToko: 'Dapur ReBite',
    isAvailable: true,
  };

  let service: OrdersService;
  let prisma: {
    $transaction: jest.Mock;
    product: { findMany: jest.Mock };
  };
  let tx: {
    user: { findUnique: jest.Mock };
    product: { findUnique: jest.Mock; updateMany: jest.Mock };
    order: { create: jest.Mock };
  };
  let config: { get: jest.Mock };

  beforeEach(() => {
    tx = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: 3 }) },
      product: {
        findUnique: jest.fn().mockResolvedValue(product),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      order: {
        create: jest.fn().mockResolvedValue({
          id: 11,
          totalHarga: 19000,
          items: [],
        }),
      },
    };
    prisma = {
      $transaction: jest.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
      product: { findMany: jest.fn().mockResolvedValue([product]) },
    };
    config = {
      get: jest.fn(
        (key: string) =>
          ({
            GROQ_API_KEY: 'test-key',
            GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions',
            GROQ_MODEL: 'test-model',
          })[key],
      ),
    };
    service = new OrdersService(
      prisma as unknown as PrismaService,
      config as unknown as ConfigService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates an order, applies the promo, and decrements stock transactionally', async () => {
    await service.checkout(
      {
        productId: 7,
        quantity: 2,
        paymentMethod: 'ewallet',
        promoCode: 'HEMAT10',
      },
      3,
    );

    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 7, stok: { gte: 2 }, isAvailable: true },
      data: { stok: { decrement: 2 } },
    });
    expect(tx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 3,
          totalHarga: 19000,
          metodeBayar: 'ewallet',
        }),
      }),
    );
  });

  it('rejects stale prices before changing stock', async () => {
    await expect(
      service.checkout(
        {
          productId: 7,
          quantity: 1,
          paymentMethod: 'card',
          expectedPrice: 500,
        },
        3,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });

  it('rejects checkout for a missing user', async () => {
    tx.user.findUnique.mockResolvedValue(null);

    await expect(
      service.checkout(
        { productId: 7, quantity: 1, paymentMethod: 'ewallet' },
        99,
      ),
    ).rejects.toThrow(NotFoundException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('rejects a quantity larger than available stock', async () => {
    await expect(
      service.checkout(
        { productId: 7, quantity: 6, paymentMethod: 'ewallet' },
        3,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('rejects checkout if stock changes before the conditional decrement', async () => {
    tx.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.checkout(
        { productId: 7, quantity: 2, paymentMethod: 'ewallet' },
        3,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('requests budget recommendations from the configured LLM and caps quantity to budget and stock', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  recommendations: [
                    {
                      productId: 7,
                      quantity: 8,
                      reason: 'Cocok untuk makan siang.',
                    },
                    { productId: 999, quantity: 1, reason: 'ID tidak ada.' },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const result = await service.recommendByBudget(21000);

    expect(result.source).toBe('ai');
    const body = JSON.parse(
      jest.mocked(global.fetch).mock.calls[0][1]?.body as string,
    );
    const payload = JSON.parse(body.messages[1].content);
    expect(payload.products[0]).not.toHaveProperty('gambar');
    expect(payload.products[0]).not.toHaveProperty('namaToko');
    expect(result.recommendations).toEqual([
      expect.objectContaining({
        id: 7,
        quantity: 2,
        estimatedTotal: 21000,
        reason: 'Cocok untuk makan siang.',
      }),
    ]);
  });

  it('reports missing LLM configuration', async () => {
    config.get.mockReturnValue(undefined);

    await expect(service.recommendByBudget(21000)).resolves.toMatchObject({
      source: 'fallback',
      recommendations: [{ id: 7, estimatedTotal: 11000 }],
    });
  });

  it('reports an unavailable LLM provider', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('', { status: 503 }));

    await expect(service.recommendByBudget(21000)).resolves.toMatchObject({
      source: 'fallback',
      recommendations: [{ id: 7, estimatedTotal: 11000 }],
    });
  });
});
