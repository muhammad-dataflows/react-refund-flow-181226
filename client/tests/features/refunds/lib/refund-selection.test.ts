import { describe, expect, it } from 'vitest';
import { calculateRefundAmount, EMPTY_SELECTION, hasRefundable, isAddonRefundable, isAddonSelected, isDeliveryFeeRefundable, isFullRefund, isSelectionEmpty, lineCheckState, lineHasRefundable, lineRefundAmount, orderCheckState, type RefundSelection, toggleAddon, toggleAll, toggleDeliveryFee, toggleLine, toggleUnit, toRefundRequest } from '@/features/refunds/lib/refund-selection';
import { freeDeliveryOrderFixture as freeDelivery, mixedOrderFixture as order, refundedOrderFixture as refunded } from '@tests/features/orders/__fixtures__/orders';

// These amounts match server/tests/features/refunds/refund-calculation.test.ts:
// ORD-10482 still owes 61.50 in total, including the paid add-ons on refunded unit L2-2 (1.50 + 1.00),
// which can't be refunded on their own: only a full refund takes them.
const amount = (selection: RefundSelection) => calculateRefundAmount(order, selection);
const [latte, americano, croissant] = order.items;

describe('refund amount', () => {
  it('is zero with nothing selected', () => {
    expect(amount(EMPTY_SELECTION)).toBe(0);
    expect(isSelectionEmpty(EMPTY_SELECTION)).toBe(true);
  });

  it('refunds a unit with its paid add-ons', () => {
    const selection = toggleUnit(EMPTY_SELECTION, 'L1-2', true);

    expect(amount(selection)).toBe(15.9);
    expect(isAddonSelected(selection, 'L1-2', 'A1')).toBe(true);
  });

  it('refunds an add-on on its own', () => {
    expect(amount(toggleAddon(EMPTY_SELECTION, 'L2-1', 'A2', true))).toBe(1.5);
  });

  it('does not allow refunding paid add-ons left on an already refunded unit', () => {
    const [refundedUnit, paidUnit] = [americano.units[1], americano.units[0]];

    expect(isAddonRefundable(refundedUnit, refundedUnit.addons[0])).toBe(false);
    expect(isAddonRefundable(paidUnit, paidUnit.addons[0])).toBe(true);
  });

  it('does not count an add-on twice once its unit is selected', () => {
    let selection = toggleAddon(EMPTY_SELECTION, 'L2-1', 'A2', true);
    selection = toggleUnit(selection, 'L2-1', true);

    expect(selection.addonKeys).toEqual([]);
    expect(amount(selection)).toBe(14.4);
  });

  it('unselects the add-ons when their unit is unselected', () => {
    let selection = toggleUnit(EMPTY_SELECTION, 'L2-1', true);
    selection = toggleUnit(selection, 'L2-1', false);

    expect(isAddonSelected(selection, 'L2-1', 'A2')).toBe(false);
    expect(amount(selection)).toBe(0);
  });

  it('adds the delivery fee', () => {
    expect(amount(toggleDeliveryFee(EMPTY_SELECTION, true))).toBe(5);
  });

  it('sums units without floating point drift', () => {
    expect(amount(toggleLine(croissant.units, EMPTY_SELECTION, true))).toBe(23.7);
  });

  it('refunds a zero-priced add-on with its unit', () => {
    expect(calculateRefundAmount(freeDelivery, toggleUnit(EMPTY_SELECTION, 'L1-1', true))).toBe(12.9);
  });
});

describe('line selection', () => {
  it('selects every paid unit but not the add-ons left on refunded units', () => {
    const selection = toggleLine(americano.units, EMPTY_SELECTION, true);

    expect(selection.unitIds).toEqual(['L2-1']);
    expect(selection.addonKeys).toEqual([]);
    expect(amount(selection)).toBe(14.4);
    expect(lineCheckState(americano.units, selection)).toBe(true);
  });

  it('clears the whole line', () => {
    const selection = toggleLine(americano.units, toggleLine(americano.units, EMPTY_SELECTION, true), false);

    expect(selection).toEqual(EMPTY_SELECTION);
  });

  it('is indeterminate when only part of the line is selected', () => {
    expect(lineCheckState(americano.units, toggleAddon(EMPTY_SELECTION, 'L2-1', 'A3', true))).toBe('indeterminate');
    expect(lineCheckState(croissant.units, toggleUnit(EMPTY_SELECTION, 'L3-2', true))).toBe('indeterminate');
  });

  it('leaves other lines alone', () => {
    let selection = toggleUnit(EMPTY_SELECTION, 'L1-2', true);
    selection = toggleLine(croissant.units, selection, true);
    selection = toggleLine(croissant.units, selection, false);

    expect(selection.unitIds).toEqual(['L1-2']);
  });

  it('knows when a line has nothing left to refund', () => {
    expect(lineHasRefundable(latte.units)).toBe(true);
    expect(lineHasRefundable(refunded.items[0].units)).toBe(false);
  });
});

describe('select everything', () => {
  it('selects everything still paid as a full refund', () => {
    const selection = toggleAll(order, EMPTY_SELECTION, true);

    expect(selection).toEqual({
      unitIds: ['L1-2', 'L2-1', 'L3-1', 'L3-2', 'L3-3'],
      addonKeys: [],
      deliveryFee: true,
    });
    expect(amount(selection)).toBe(61.5);
    expect(orderCheckState(order, selection)).toBe(true);
    expect(isFullRefund(order, selection)).toBe(true);
  });

  it('leaves out the locked add-ons when anything else is left unselected', () => {
    const selection = toggleDeliveryFee(toggleAll(order, EMPTY_SELECTION, true), false);

    expect(isFullRefund(order, selection)).toBe(false);
    expect(amount(selection)).toBe(54);
  });

  it("counts the locked add-ons in their item's share only for a full refund", () => {
    const full = toggleAll(order, EMPTY_SELECTION, true);
    const partial = toggleLine(americano.units, EMPTY_SELECTION, true);

    // L2-1 (11.90 + 1.50 + 1.00) + locked L2-2 add-ons (1.50 + 1.00)
    expect(lineRefundAmount(order, americano, full)).toBe(16.9);
    expect(lineRefundAmount(order, americano, partial)).toBe(14.4);
  });

  it('clears everything', () => {
    expect(toggleAll(order, toggleAll(order, EMPTY_SELECTION, true), false)).toEqual(EMPTY_SELECTION);
  });

  it('is a full refund when everything is ticked one by one', () => {
    let selection = toggleLine(latte.units, EMPTY_SELECTION, true);
    selection = toggleLine(americano.units, selection, true);
    selection = toggleLine(croissant.units, selection, true);

    expect(isFullRefund(order, selection)).toBe(false);
    expect(orderCheckState(order, selection)).toBe('indeterminate');

    selection = toggleDeliveryFee(selection, true);
    expect(isFullRefund(order, selection)).toBe(true);
  });

  it('is indeterminate with only the delivery fee selected', () => {
    expect(orderCheckState(order, toggleDeliveryFee(EMPTY_SELECTION, true))).toBe('indeterminate');
  });

  it('skips a zero delivery fee', () => {
    const selection = toggleAll(freeDelivery, EMPTY_SELECTION, true);

    expect(selection.deliveryFee).toBe(false);
    expect(isDeliveryFeeRefundable(freeDelivery)).toBe(false);
    expect(isFullRefund(freeDelivery, selection)).toBe(true);
  });
});

describe('hasRefundable', () => {
  it('is false only when everything is already refunded', () => {
    expect(hasRefundable(order)).toBe(true);
    expect(hasRefundable(freeDelivery)).toBe(true);
    expect(hasRefundable(refunded)).toBe(false);
  });
});

describe('toRefundRequest', () => {
  const form = { reason: 'quality_issue', remarks: '', channel: 'original_payment_method' } as const;

  it('sends only the order id for a full refund', () => {
    expect(toRefundRequest(order, toggleAll(order, EMPTY_SELECTION, true), form)).toEqual({
      orderId: 'ORD-10482',
      reason: 'quality_issue',
      channel: 'original_payment_method',
    });
  });

  it('sends units, add-ons and the delivery fee for a partial refund', () => {
    let selection = toggleUnit(EMPTY_SELECTION, 'L1-2', true);
    selection = toggleAddon(selection, 'L2-1', 'A2', true);

    expect(toRefundRequest(order, selection, form)).toEqual({
      orderId: 'ORD-10482',
      reason: 'quality_issue',
      channel: 'original_payment_method',
      unitIds: ['L1-2'],
      addons: [{ unitId: 'L2-1', addonId: 'A2' }],
      deliveryFee: false,
    });
  });

  it('sends remarks only for the "other" reason', () => {
    const selection = toggleUnit(EMPTY_SELECTION, 'L1-2', true);

    expect(toRefundRequest(order, selection, { ...form, remarks: 'kept out' })).not.toHaveProperty('remarks');
    expect(toRefundRequest(order, selection, { ...form, reason: 'other', remarks: 'Spilled' }).remarks).toBe('Spilled');
  });
});
