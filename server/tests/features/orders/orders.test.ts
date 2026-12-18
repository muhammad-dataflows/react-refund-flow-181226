import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { ordersSeed } from '@/features/orders/orders.seed.js';
import { getOrder, listOrders, resetOrders, saveOrder } from '@/features/orders/orders.store.js';
import { applyRefund, planRefund } from '@/features/refunds/refund-calculation.js';

const app = createApp();

const refundOrder = (orderId: string) => {
  const order = getOrder(orderId);
  if (!order) throw new Error(`Missing ${orderId}`);
  saveOrder(applyRefund(order, planRefund(order, {})));
};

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
      const res = await request(app).get('/api/orders').query({ page: 2, pageSize: 1 });

      expect(res.status).toBe(200);
      expect(res.body.data.map((o: { orderId: string }) => o.orderId)).toEqual(['ORD-10483']);
      expect(res.body.meta).toEqual({ page: 2, pageSize: 1, total: 2, totalPages: 2 });
    });

    it('returns an empty page past the end', async () => {
      const res = await request(app).get('/api/orders').query({ page: 99, pageSize: 2 });

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta.total).toBe(2);
    });

    it('lists every status when no status filter is given', async () => {
      refundOrder('ORD-10483');
      const res = await request(app).get('/api/orders');

      expect(res.body.data.map((o: { status: string }) => o.status)).toEqual(['completed', 'refunded']);
    });

    it.each([
      ['completed', ['ORD-10482']],
      ['refunded', ['ORD-10483']],
    ])('filters by status=%s', async (status, ids) => {
      refundOrder('ORD-10483');
      const res = await request(app).get('/api/orders').query({ status });

      expect(res.status).toBe(200);
      expect(res.body.data.map((o: { orderId: string }) => o.orderId)).toEqual(ids);
      expect(res.body.meta).toEqual({ page: 1, pageSize: 10, total: 1, totalPages: 1 });
    });

    it('returns an empty page when no order has that status', async () => {
      const res = await request(app).get('/api/orders').query({ status: 'refunded' });

      expect(res.body.data).toEqual([]);
      expect(res.body.meta).toEqual({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
    });

    it.each([{ page: 0 }, { page: 'abc' }, { pageSize: 0 }, { pageSize: 101 }, { status: 'cancelled' }, { status: 'all' }])(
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

  describe('GET /api/orders/statuses', () => {
    it('lists the statuses the order list can be filtered by', async () => {
      const res = await request(app).get('/api/orders/statuses');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        data: [
          { value: 'completed', label: 'Completed' },
          { value: 'refunded', label: 'Refunded' },
        ],
      });
    });

    it('offers only statuses the status filter accepts', async () => {
      const { data } = (await request(app).get('/api/orders/statuses')).body;

      for (const { value } of data) {
        expect((await request(app).get('/api/orders').query({ status: value })).status).toBe(200);
      }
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
