import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

describe('ReBite API', () => {
  let app: INestApplication;
  let token: string;
  const db = {
    order: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    product: {
      update: jest.fn().mockResolvedValue({ id: 5, isAvailable: false }),
    },
    ticket: {
      upsert: jest.fn(),
      findUnique: jest.fn().mockResolvedValue({ order: { userId: 19 } }),
    },
  };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(db)
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    token =
      'Bearer ' +
      app.get(JwtService).sign({ sub: 7, email: 'test@example.com' });
  });
  afterAll(async () => {
    await app?.close();
  });
  const api = () => request(app.getHttpServer());

  it('exposes the API with Helmet and rate limits', () =>
    api()
      .get('/api')
      .expect(200)
      .expect('X-Content-Type-Options', 'nosniff')
      .expect('X-RateLimit-Limit', '100')
      .expect('Hello World!'));
  it('rejects IDs outside the database range', async () => {
    await api().get('/api/products/0').expect(400);
    await api().get('/api/products/2147483648').expect(400);
    await api()
      .get('/api/order-history/-4')
      .set('Authorization', token)
      .expect(400);
  });
  it('limits login requests', async () => {
    for (let i = 0; i < 10; i++)
      await api().post('/api/auth/login').send({}).expect(400);
    await api().post('/api/auth/login').send({}).expect(429);
  });
  it('returns a real QR for a paid order and reopens the same ticket', async () => {
    const order = { id: 22, userId: 7, status: 'PAID', items: [] };
    const ticket = {
      id: 9,
      orderId: 22,
      kode: 'RB-TEST',
      qrData: 'RB-TEST',
      status: 'ACTIVE',
    };
    db.order.findUnique.mockResolvedValueOnce(order);
    db.ticket.upsert.mockResolvedValueOnce(ticket);
    db.ticket.findUnique.mockResolvedValueOnce({ ...ticket, order });
    const { body } = await api()
      .post('/api/tickets')
      .set('Authorization', token)
      .send({ orderId: 22 })
      .expect(201);
    expect(body.qrCode).toMatch(/^data:image\/png;base64,/);
    const reopened = await api()
      .get('/api/tickets/9')
      .set('Authorization', token)
      .expect(200);
    expect(reopened.body.qrCode).toBe(body.qrCode);
    expect(reopened.body.order.id).toBe(22);
    db.order.findUnique.mockClear();
  });
  it('documents Bearer and checkout DTO', async () => {
    await api().get('/api/docs/').expect(200);
    const { body } = await api().get('/api/docs-json').expect(200);
    expect(body.components.securitySchemes.bearer.scheme).toBe('bearer');
    expect(body.components.schemas.CheckoutDto.required).toContain('quantity');
    expect(body.paths['/api/order-history/me'].get.security).toBeDefined();
    for (const path of Object.values(body.paths)) {
      for (const operation of Object.values(
        path as Record<string, { responses: object }>,
      )) {
        expect(
          Object.keys(operation.responses).some((status) =>
            status.startsWith('2'),
          ),
        ).toBe(true);
      }
    }
  });
  it.each([
    '/api/users/me',
    '/api/order-history/me',
    '/api/tickets/4',
    '/api/auth/me',
  ])('requires JWT on %s', (path) => api().get(path).expect(401));
  it.each([
    '/api/orders/checkout',
    '/api/orders/budget-recommendation',
    '/api/ai/foods/4/information',
    '/api/tickets',
    '/api/tickets/test/verify',
  ])('protects POST %s', (path) => api().post(path).send({}).expect(401));
  it('scopes the query to the signed-in user', async () => {
    await api()
      .get('/api/order-history/me?page=2&limit=5')
      .set('Authorization', token)
      .expect(200);
    expect(db.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 7 }, skip: 5, take: 6 }),
    );
    await api()
      .get('/api/order-history/me?limit=101')
      .set('Authorization', token)
      .expect(400);
  });
  it('rejects access to other accounts', async () => {
    for (const path of [
      'order-history/user/8',
      'order-history/user/8/ai-summary',
      'tickets/4',
    ]) {
      await api()
        .get('/api/' + path)
        .set('Authorization', token)
        .expect(403);
    }
    await api()
      .get('/api/order-history/4')
      .set('Authorization', token)
      .expect(404);
    await api()
      .patch('/api/order-history/4/cancel')
      .set('Authorization', token)
      .expect(404);
    for (const [query] of db.order.findUnique.mock.calls)
      expect(query.where).toEqual({ id: 4, userId: 7 });
  });
  it('rejects invalid payment, user override and empty questions', async () => {
    await api()
      .post('/api/orders/checkout')
      .set('Authorization', token)
      .send({ productId: 7, quantity: 1, paymentMethod: 'cash', userId: 4 })
      .expect(400);
    await api()
      .post('/api/ai/foods/1/information')
      .set('Authorization', token)
      .send({ question: '  <> ' })
      .expect(400);
  });
  it.each(['post', 'patch', 'delete'] as const)(
    'blocks catalog %s for guests and regular users',
    async (method) => {
      const path = method === 'post' ? '/api/products' : '/api/products/5';
      await api()[method](path).expect(401);
      await api()[method](path).set('Authorization', token).expect(403);
    },
  );

  it('protects ticket redemption separately from the format check', async () => {
    const path = '/api/tickets/verify';
    await api().post(path).expect(401);
    await api()
      .post(path)
      .set('Authorization', token)
      .send({ kode: 'RB-TEST' })
      .expect(403);
    const { body } = await api().get('/api/docs-json').expect(200);
    expect(body.paths[path].post.security).toBeDefined();
    expect(body.paths[path].post.responses['409']).toBeDefined();
  });

  it('restricts soft deletion to admins', async () => {
    await api()
      .delete('/api/products/5')
      .set('Authorization', token)
      .expect(403);
    const admin = app.get(JwtService).sign({ sub: 10 });
    await api()
      .delete('/api/products/5')
      .set('Authorization', 'Bearer ' + admin)
      .expect(200);
    expect(db.product.update).toHaveBeenCalledWith({
      where: { id: 5, isAvailable: true },
      data: { isAvailable: false },
    });
  });
});
