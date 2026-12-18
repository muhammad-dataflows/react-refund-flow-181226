import { describe, expect, it } from 'vitest';
import type { Order, OrderItem } from '@/features/orders/types';
import { countRefundedUnits, countUnits, itemTotal, orderTotal, refundedTotal, unitTotal } from '@/features/orders/lib/order-totals';
import { mixedOrderFixture, refundedOrderFixture } from '@tests/features/orders/__fixtures__/orders';

const latte: OrderItem = {
  lineId: 'L1',
  name: 'Iced Spanish Latte',
  unitPrice: 13.9,
  units: [
    {
      unitId: 'L1-1',
      status: 'refunded',
      addons: [{ addonId: 'A1', name: 'Extra Shot', unitPrice: 2, status: 'refunded' }],
    },
    {
      unitId: 'L1-2',
      status: 'paid',
      addons: [{ addonId: 'A1', name: 'Extra Shot', unitPrice: 2, status: 'paid' }],
    },
  ],
};

const croissant: OrderItem = {
  lineId: 'L3',
  name: 'Butter Croissant',
  unitPrice: 7.9,
  units: [
    { unitId: 'L3-1', status: 'paid', addons: [] },
    { unitId: 'L3-2', status: 'paid', addons: [] },
    { unitId: 'L3-3', status: 'paid', addons: [] },
  ],
};

const order: Order = {
  orderId: 'ORD-1',
  status: 'completed',
  country: 'MY',
  placedAt: '2026-10-26T01:15:00Z',
  currency: 'MYR',
  deliveryFee: 5,
  deliveryFeeStatus: 'paid',
  items: [latte, croissant],
};

describe('order totals', () => {
  it('unitTotal adds add-ons to the unit price', () => {
    expect(unitTotal(latte, latte.units[0])).toBe(15.9);
    expect(unitTotal(croissant, croissant.units[0])).toBe(7.9);
  });

  it('itemTotal sums every unit regardless of status', () => {
    expect(itemTotal(latte)).toBe(31.8);
  });

  it('itemTotal avoids floating point drift', () => {
    // 7.9 * 3 in floats is 23.700000000000003
    expect(itemTotal(croissant)).toBe(23.7);
  });

  it('orderTotal includes items and the delivery fee', () => {
    expect(orderTotal(order)).toBe(60.5);
  });

  it('orderTotal handles a zero delivery fee and zero-priced add-ons', () => {
    const free: Order = {
      ...order,
      deliveryFee: 0,
      items: [
        {
          lineId: 'L1',
          name: 'Iced Chocolate',
          unitPrice: 12.9,
          units: [
            {
              unitId: 'L1-1',
              status: 'paid',
              addons: [{ addonId: 'A6', name: 'Less Ice', unitPrice: 0, status: 'paid' }],
            },
          ],
        },
      ],
    };
    expect(orderTotal(free)).toBe(12.9);
  });

  it('counts units and refunded units', () => {
    expect(countUnits(order)).toBe(5);
    expect(countRefundedUnits(latte)).toBe(1);
    expect(countRefundedUnits(croissant)).toBe(0);
  });

  it('refundedTotal counts refunded units with their refunded add-ons', () => {
    // L1-1 13.90 + Extra Shot 2.00
    expect(refundedTotal(order)).toBe(15.9);
  });

  it('refundedTotal counts a refunded unit without its add-ons that are still paid', () => {
    // L1-1 (13.90 + 2.00) + L2-2 11.90; L2-2's add-ons are still paid
    expect(refundedTotal(mixedOrderFixture)).toBe(27.8);
  });

  it('refundedTotal includes a refunded delivery fee and equals the order total when everything is refunded', () => {
    expect(refundedTotal(refundedOrderFixture)).toBe(orderTotal(refundedOrderFixture));
    expect(refundedTotal({ ...order, deliveryFeeStatus: 'refunded' })).toBe(20.9);
  });

  it('refundedTotal is zero when nothing is refunded', () => {
    expect(refundedTotal({ ...order, items: [croissant] })).toBe(0);
  });
});
