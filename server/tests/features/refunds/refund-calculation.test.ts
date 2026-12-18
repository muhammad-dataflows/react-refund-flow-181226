import { describe, expect, it } from 'vitest';
import { ordersSeed } from '@/features/orders/orders.seed.js';
import type { Order } from '@/features/orders/orders.types.js';
import { applyRefund, deriveOrderStatus, isFullRefundRequest, planRefund, RefundError } from '@/features/refunds/refund-calculation.js';
import { freeDeliveryOrder, fullyRefundedOrder } from './__fixtures__/orders.js';

const seed = (orderId: string): Order => structuredClone(ordersSeed.find((o) => o.orderId === orderId)) as Order;

// ORD-10482 still owes: L1-2 (13.90 + 2.00), L2-1 (11.90 + 1.50 + 1.00), L3-1..3 (3 × 7.90),
// delivery (5.00) and the paid add-ons on refunded unit L2-2 (1.50 + 1.00) = 61.50.
// Those L2-2 add-ons can't be refunded on their own, only by the refund that clears everything else.
const mixed = () => seed('ORD-10482');

const expectRefundError = (fn: () => unknown, status: number, message: RegExp) => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(RefundError);
    expect((error as RefundError).status).toBe(status);
    expect((error as RefundError).message).toMatch(message);
    return;
  }
  throw new Error('Expected a RefundError');
};

describe('isFullRefundRequest', () => {
  it('is true only when no selection keys are given', () => {
    expect(isFullRefundRequest({})).toBe(true);
    expect(isFullRefundRequest({ unitIds: [] })).toBe(false);
    expect(isFullRefundRequest({ deliveryFee: false })).toBe(false);
  });
});

describe('planRefund: amounts', () => {
  it('refunds a unit with its paid add-ons', () => {
    const plan = planRefund(mixed(), { unitIds: ['L1-2'] });

    expect(plan.amount).toBe(15.9);
    expect(plan.unitIds).toEqual(['L1-2']);
    expect(plan.addons).toEqual([]);
    expect(plan.full).toBe(false);
  });

  it('refunds a unit without add-ons', () => {
    expect(planRefund(mixed(), { unitIds: ['L3-1'] }).amount).toBe(7.9);
  });

  it('refunds an add-on on its own', () => {
    const plan = planRefund(mixed(), { addons: [{ unitId: 'L2-1', addonId: 'A2' }] });

    expect(plan.amount).toBe(1.5);
    expect(plan.unitIds).toEqual([]);
    expect(plan.addons).toEqual([{ unitId: 'L2-1', addonId: 'A2' }]);
  });

  it('refunds several add-ons in one request', () => {
    const plan = planRefund(mixed(), {
      addons: [
        { unitId: 'L2-1', addonId: 'A2' },
        { unitId: 'L2-1', addonId: 'A3' },
        { unitId: 'L1-2', addonId: 'A1' },
      ],
    });

    expect(plan.amount).toBe(4.5);
  });

  it('does not count an add-on twice when its unit is also refunded', () => {
    const plan = planRefund(mixed(), { unitIds: ['L2-1'], addons: [{ unitId: 'L2-1', addonId: 'A2' }] });

    expect(plan.amount).toBe(14.4);
    expect(plan.addons).toEqual([]);
  });

  it('ignores duplicate ids', () => {
    const plan = planRefund(mixed(), {
      unitIds: ['L1-2', 'L1-2'],
      addons: [
        { unitId: 'L2-1', addonId: 'A2' },
        { unitId: 'L2-1', addonId: 'A2' },
      ],
    });

    expect(plan.amount).toBe(17.4);
    expect(plan.unitIds).toEqual(['L1-2']);
    expect(plan.addons).toHaveLength(1);
  });

  it('refunds only the delivery fee', () => {
    expect(planRefund(mixed(), { deliveryFee: true }).amount).toBe(5);
  });

  it('combines units, add-ons and delivery without floating point drift', () => {
    const plan = planRefund(mixed(), {
      unitIds: ['L3-1', 'L3-2', 'L3-3'],
      addons: [{ unitId: 'L2-1', addonId: 'A3' }],
      deliveryFee: true,
    });

    expect(plan.amount).toBe(29.7);
  });

  it('handles a zero-priced add-on', () => {
    const plan = planRefund(structuredClone(freeDeliveryOrder), { unitIds: ['L1-1'] });

    expect(plan.amount).toBe(14.4);
  });
});

describe('planRefund: full refund', () => {
  it('refunds everything still paid when no selection is given', () => {
    const plan = planRefund(mixed(), {});

    expect(plan.amount).toBe(61.5);
    expect(plan.unitIds).toEqual(['L1-2', 'L2-1', 'L3-1', 'L3-2', 'L3-3']);
    expect(plan.addons).toEqual([
      { unitId: 'L2-2', addonId: 'A2' },
      { unitId: 'L2-2', addonId: 'A3' },
    ]);
    expect(plan.deliveryFee).toBe(true);
    expect(plan.full).toBe(true);
  });

  it('marks an explicit selection of everything as full', () => {
    const plan = planRefund(mixed(), {
      unitIds: ['L1-2', 'L2-1', 'L3-1', 'L3-2', 'L3-3'],
      deliveryFee: true,
    });

    expect(plan.full).toBe(true);
    expect(plan.amount).toBe(61.5);
    expect(plan.addons).toEqual([
      { unitId: 'L2-2', addonId: 'A2' },
      { unitId: 'L2-2', addonId: 'A3' },
    ]);
  });

  it('leaves the locked add-ons alone when something else is not refunded', () => {
    const plan = planRefund(mixed(), { unitIds: ['L1-2', 'L2-1', 'L3-1', 'L3-2', 'L3-3'] });

    expect(plan.full).toBe(false);
    expect(plan.addons).toEqual([]);
    expect(plan.amount).toBe(54.0);
  });

  it('makes the full refund equal the order total minus what was already refunded', () => {
    // Order total 89.30, already refunded 27.80 (L1-1 13.90 + 2.00, L2-2 11.90)
    expect(planRefund(mixed(), {}).amount).toBe(61.5);
  });

  it('treats a free-delivery order as full without the delivery fee', () => {
    const plan = planRefund(structuredClone(freeDeliveryOrder), { unitIds: ['L1-1', 'L2-1', 'L2-2'] });

    expect(plan.full).toBe(true);
  });
});

describe('planRefund: errors', () => {
  it('rejects an empty selection', () => {
    expectRefundError(() => planRefund(mixed(), { unitIds: [], addons: [], deliveryFee: false }), 400, /Select at least one/);
  });

  it('rejects an unknown unit', () => {
    expectRefundError(() => planRefund(mixed(), { unitIds: ['L9-9'] }), 400, /Unit L9-9 is not in order/);
  });

  it('rejects an unknown add-on, including a real add-on on the wrong unit', () => {
    expectRefundError(
      () => planRefund(mixed(), { addons: [{ unitId: 'L3-1', addonId: 'A1' }] }),
      400,
      /Add-on A1 on unit L3-1 is not in order/,
    );
  });

  it('rejects a unit that is already refunded', () => {
    expectRefundError(() => planRefund(mixed(), { unitIds: ['L1-1'] }), 409, /Unit L1-1 is already refunded/);
  });

  it('rejects an add-on that is already refunded', () => {
    expectRefundError(
      () => planRefund(mixed(), { addons: [{ unitId: 'L1-1', addonId: 'A1' }] }),
      409,
      /Add-on A1 on unit L1-1 is already refunded/,
    );
  });

  it('rejects a paid add-on left on an already refunded unit', () => {
    expectRefundError(
      () => planRefund(mixed(), { addons: [{ unitId: 'L2-2', addonId: 'A3' }] }),
      409,
      /Unit L2-2 is already refunded, so its add-ons cannot be refunded/,
    );
  });

  it('rejects a delivery fee that is already refunded', () => {
    expectRefundError(() => planRefund(structuredClone(fullyRefundedOrder), { deliveryFee: true }), 409, /Delivery fee is already refunded/);
  });

  it('rejects a full refund of a fully refunded order', () => {
    expectRefundError(() => planRefund(structuredClone(fullyRefundedOrder), {}), 409, /already fully refunded/);
  });

  it('rejects a cancelled order', () => {
    expectRefundError(() => planRefund({ ...mixed(), status: 'cancelled' }, {}), 409, /cancelled/);
  });
});

describe('applyRefund', () => {
  it('marks a unit and all its add-ons as refunded', () => {
    const order = applyRefund(mixed(), { unitIds: ['L2-1'], addons: [], deliveryFee: false });
    const unit = order.items[1].units[0];

    expect(unit.status).toBe('refunded');
    expect(unit.addons.map((a) => a.status)).toEqual(['refunded', 'refunded']);
    expect(order.status).toBe('completed');
  });

  it('marks only the chosen add-on when refunded on its own', () => {
    const order = applyRefund(mixed(), { unitIds: [], addons: [{ unitId: 'L2-1', addonId: 'A2' }], deliveryFee: false });
    const unit = order.items[1].units[0];

    expect(unit.status).toBe('paid');
    expect(unit.addons.map((a) => a.status)).toEqual(['refunded', 'paid']);
  });

  it('marks the delivery fee and sets the order to refunded once nothing is left', () => {
    const order = mixed();
    const plan = planRefund(order, {});
    const updated = applyRefund(order, plan);

    expect(updated.deliveryFeeStatus).toBe('refunded');
    expect(updated.status).toBe('refunded');
  });

  it('does not mutate the original order', () => {
    const order = mixed();
    applyRefund(order, { unitIds: ['L1-2'], addons: [], deliveryFee: true });

    expect(order).toEqual(mixed());
  });
});

describe('deriveOrderStatus', () => {
  it('is completed when nothing is refunded', () => {
    expect(deriveOrderStatus(seed('ORD-10483'))).toBe('completed');
  });

  it('stays completed when only some lines are refunded', () => {
    expect(deriveOrderStatus(mixed())).toBe('completed');
  });

  it('is refunded when everything is refunded', () => {
    expect(deriveOrderStatus(structuredClone(fullyRefundedOrder))).toBe('refunded');
  });

  it('ignores paid add-ons left on a refunded unit', () => {
    const order = mixed();
    for (const item of order.items) for (const unit of item.units) unit.status = 'refunded';
    order.deliveryFeeStatus = 'refunded';

    expect(order.items[1].units[1].addons.every((addon) => addon.status === 'paid')).toBe(true);
    expect(deriveOrderStatus(order)).toBe('refunded');
  });
});
