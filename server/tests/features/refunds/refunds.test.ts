import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { getOrder, resetOrders } from '@/features/orders/orders.store.js';

const app = createApp();

const base = { reason: 'quality_issue', channel: 'original_payment_method' } as const;
const refund = (body: object) => request(app).post('/api/refunds').send(body);

describe('POST /api/refunds', () => {
  beforeEach(() => {
    resetOrders();
  });

  it('refunds selected units, add-ons and the delivery fee', async () => {
    const res = await refund({
      ...base,
      orderId: 'ORD-10482',
      unitIds: ['L1-2'],
      addons: [{ unitId: 'L2-1', addonId: 'A2' }],
      deliveryFee: true,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.refund).toMatchObject({
      orderId: 'ORD-10482',
      type: 'partial',
      unitIds: ['L1-2'],
      addons: [{ unitId: 'L2-1', addonId: 'A2' }],
      deliveryFee: true,
      amount: 22.4,
      currency: 'MYR',
      reason: 'quality_issue',
      channel: 'original_payment_method',
    });
    expect(res.body.data.refund.refundId).toMatch(/^RF-[0-9A-F]{8}$/);
    expect(Date.parse(res.body.data.refund.createdAt)).not.toBeNaN();
    expect(res.body.data.order.status).toBe('completed');
  });

  it('saves the change so the order list shows it', async () => {
    await refund({ ...base, orderId: 'ORD-10483', unitIds: ['L2-1'] });

    const order = (await request(app).get('/api/orders')).body.data.find((o: { orderId: string }) => o.orderId === 'ORD-10483');
    expect(order.items[1].units[0].status).toBe('refunded');
    expect(order.status).toBe('completed');
  });

  it('does a full refund when only the order id is sent', async () => {
    const res = await refund({ ...base, orderId: 'ORD-10482' });

    expect(res.status).toBe(201);
    expect(res.body.data.refund.type).toBe('full');
    expect(res.body.data.refund.amount).toBe(61.5);
    expect(getOrder('ORD-10482')?.items[1].units[1].addons.map((a) => a.status)).toEqual(['refunded', 'refunded']);
    expect(res.body.data.order.status).toBe('refunded');
    expect(getOrder('ORD-10482')?.deliveryFeeStatus).toBe('refunded');
  });

  it('keeps remarks only for the "other" reason', async () => {
    const other = await refund({ ...base, orderId: 'ORD-10483', unitIds: ['L1-1'], reason: 'other', remarks: '  Cup was cracked  ' });
    const notOther = await refund({ ...base, orderId: 'ORD-10483', unitIds: ['L2-1'], remarks: 'Ignored' });

    expect(other.body.data.refund.remarks).toBe('Cup was cracked');
    expect(notOther.body.data.refund).not.toHaveProperty('remarks');
  });

  it('accepts the in-app credit channel', async () => {
    const res = await refund({ ...base, orderId: 'ORD-10483', unitIds: ['L1-1'], channel: 'in_app_credit' });

    expect(res.body.data.refund.channel).toBe('in_app_credit');
  });

  it.each([
    [{ orderId: 'ORD-10482', channel: 'in_app_credit' }, /reason/],
    [{ orderId: 'ORD-10482', reason: 'wrong_item' }, /channel/],
    [{ ...base, orderId: 'ORD-10482', reason: 'changed_mind' }, /reason/],
    [{ ...base, orderId: 'ORD-10482', channel: 'cash' }, /channel/],
    [{ ...base, orderId: 'ORD-10482', reason: 'other' }, /remarks is required/],
    [{ ...base, orderId: 'ORD-10482', reason: 'other', remarks: '   ' }, /remarks is required/],
    [{ ...base, orderId: 'ORD-10482', reason: 'other', remarks: 'x'.repeat(51) }, /remarks/],
    [{ ...base, orderId: 'ORD-10482', unitIds: 'L1-2' }, /unitIds/],
    [{ ...base, orderId: 'ORD-10482', addons: [{ addonId: 'A1' }] }, /addons/],
    [{ ...base }, /orderId/],
  ])('rejects invalid body %o with 400', async (body, message) => {
    const res = await refund(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/^Invalid request/);
    expect(res.body.error).toMatch(message);
  });

  it('accepts remarks of exactly 50 characters', async () => {
    const res = await refund({ ...base, orderId: 'ORD-10483', unitIds: ['L1-1'], reason: 'other', remarks: 'x'.repeat(50) });

    expect(res.status).toBe(201);
  });

  it('returns 404 for an unknown order', async () => {
    const res = await refund({ ...base, orderId: 'ORD-00000' });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Order ORD-00000 not found');
  });

  it('returns 400 for an empty selection', async () => {
    const res = await refund({ ...base, orderId: 'ORD-10482', unitIds: [] });

    expect(res.status).toBe(400);
  });

  it('returns 409 when refunding the same unit twice', async () => {
    await refund({ ...base, orderId: 'ORD-10482', unitIds: ['L1-2'] });
    const res = await refund({ ...base, orderId: 'ORD-10482', unitIds: ['L1-2'] });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Unit L1-2 is already refunded');
  });

  it('returns 409 for an add-on on an already refunded unit and changes nothing', async () => {
    const res = await refund({ ...base, orderId: 'ORD-10482', addons: [{ unitId: 'L2-2', addonId: 'A3' }] });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Unit L2-2 is already refunded, so its add-ons cannot be refunded');
    expect(getOrder('ORD-10482')?.items[1].units[1].addons[1].status).toBe('paid');
  });

  it('returns 409 for a full refund of a fully refunded order', async () => {
    await refund({ ...base, orderId: 'ORD-10483' });
    const res = await refund({ ...base, orderId: 'ORD-10483' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Order ORD-10483 is already fully refunded');
  });

  it('leaves the order unchanged when the request fails', async () => {
    const before = structuredClone(getOrder('ORD-10482'));
    await refund({ ...base, orderId: 'ORD-10482', unitIds: ['L1-2', 'L1-1'] });

    expect(getOrder('ORD-10482')).toEqual(before);
  });

  it('is undone by POST /api/orders/reset', async () => {
    await refund({ ...base, orderId: 'ORD-10482' });
    await request(app).post('/api/orders/reset');

    expect(getOrder('ORD-10482')?.status).toBe('completed');
  });
});
