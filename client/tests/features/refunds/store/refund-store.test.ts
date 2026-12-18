import { beforeEach, describe, expect, it } from 'vitest';
import { EMPTY_SELECTION } from '@/features/refunds/lib/refund-selection';
import { useRefundStore } from '@/features/refunds/store/refund-store';
import { mixedOrderFixture as order } from '@tests/features/orders/__fixtures__/orders';

const state = () => useRefundStore.getState();

describe('refund store', () => {
  beforeEach(() => {
    state().close();
  });

  it('opens on the first step with nothing selected', () => {
    state().open(order);

    expect(state().order).toBe(order);
    expect(state().step).toBe('select');
    expect(state().selection).toEqual(EMPTY_SELECTION);
  });

  it('updates the selection through its actions', () => {
    state().open(order);
    state().setUnit('L1-2', true);
    state().setAddon('L2-1', 'A2', true);
    state().setLine('L3', true);
    state().setDeliveryFee(true);

    expect(state().selection).toEqual({
      unitIds: ['L1-2', 'L3-1', 'L3-2', 'L3-3'],
      addonKeys: ['L2-1:A2'],
      deliveryFee: true,
    });
  });

  it('selects and clears everything', () => {
    state().open(order);
    state().setAll(true);
    expect(state().selection.unitIds).toHaveLength(5);

    state().setAll(false);
    expect(state().selection).toEqual(EMPTY_SELECTION);
  });

  it('moves between steps', () => {
    state().open(order);
    state().goToStep('review');

    expect(state().step).toBe('review');
  });

  it('resets when closed and when reopened', () => {
    state().open(order);
    state().setUnit('L1-2', true);
    state().goToStep('review');
    state().close();

    expect(state().order).toBeNull();

    state().open(order);
    expect(state().step).toBe('select');
    expect(state().selection).toEqual(EMPTY_SELECTION);
  });
});
