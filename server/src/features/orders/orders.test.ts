import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { ordersSeed } from './orders.seed.js';
import { listOrders, resetOrders } from './orders.store.js';

const app = createApp();

describe('orders API', () => {
  beforeEach(() => {
    resetOrders();
  });

  it('GET /api/orders returns every seeded order', async () => {
    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(ordersSeed.length);
    expect(res.body.data[0]).toEqual(ordersSeed[0]);
  });

  it('keeps the first order identical to the base order.json structure', async () => {
    const res = await request(app).get('/api/orders');
    const first = res.body.data[0];

    expect(first.orderId).toBe('ORD-10482');
    expect(first.items).toHaveLength(3);
    expect(first.items[0].units[0].addons[0]).toEqual({
      addonId: 'A1',
      name: 'Extra Shot',
      unitPrice: 2,
      status: 'refunded',
    });
  });

  it('POST /api/orders/reset restores the seed after the data changed', async () => {
    // Simulate a future update/delete by mutating the live store.
    listOrders()[0].status = 'refunded';
    listOrders().pop();

    const res = await request(app).post('/api/orders/reset');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(ordersSeed);
    expect((await request(app).get('/api/orders')).body.data).toEqual(ordersSeed);
  });

  it('never mutates the seed itself', () => {
    listOrders()[0].status = 'cancelled';

    expect(ordersSeed[0].status).toBe('completed');
  });
});
