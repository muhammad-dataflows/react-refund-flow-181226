import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { ordersSeed } from '@/features/orders/orders.seed.js';
import { listOrders, resetOrders } from '@/features/orders/orders.store.js';

const app = createApp();

describe('orders API', () => {
  beforeEach(() => {
    resetOrders();
  });

  describe('GET /api/orders', () => {
    it('returns the first page with default page size', async () => {
      const res = await request(app).get('/api/orders');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(ordersSeed);
      expect(res.body.meta).toEqual({
        page: 1,
        pageSize: 10,
        total: ordersSeed.length,
        totalPages: 1,
      });
    });

    it('paginates with page and pageSize', async () => {
      const res = await request(app).get('/api/orders').query({ page: 2, pageSize: 2 });

      expect(res.status).toBe(200);
      expect(res.body.data.map((o: { orderId: string }) => o.orderId)).toEqual(['ORD-10484', 'ORD-10485']);
      expect(res.body.meta).toEqual({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    });

    it('returns an empty page past the end', async () => {
      const res = await request(app).get('/api/orders').query({ page: 99, pageSize: 2 });

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta.total).toBe(5);
    });

    it.each([{ page: 0 }, { page: 'abc' }, { pageSize: 0 }, { pageSize: 101 }])(
      'rejects invalid query %o with 400',
      async (query) => {
        const res = await request(app).get('/api/orders').query(query);

        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/Invalid query/);
      },
    );

    it('keeps the first order identical to the base order.json structure', async () => {
      const first = (await request(app).get('/api/orders')).body.data[0];

      expect(first.orderId).toBe('ORD-10482');
      expect(first.items).toHaveLength(3);
      expect(first.items[0].units[0].addons[0]).toEqual({
        addonId: 'A1',
        name: 'Extra Shot',
        unitPrice: 2,
        status: 'refunded',
      });
    });
  });

  describe('POST /api/orders/reset', () => {
    it('restores the seed after the data changed', async () => {
      listOrders()[0].status = 'refunded';
      listOrders().pop();

      const res = await request(app).post('/api/orders/reset');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(ordersSeed);
      expect((await request(app).get('/api/orders')).body.data).toEqual(ordersSeed);
    });
  });

  it('never mutates the seed itself', () => {
    listOrders()[0].status = 'cancelled';

    expect(ordersSeed[0].status).toBe('completed');
  });
});
