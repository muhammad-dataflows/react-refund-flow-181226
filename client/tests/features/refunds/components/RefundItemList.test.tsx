import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Order } from '@/features/orders/types';
import { RefundItemList } from '@/features/refunds/components/RefundItemList';
import { EMPTY_SELECTION } from '@/features/refunds/lib/refund-selection';
import { mixedOrderFixture, refundedOrderFixture } from '@tests/features/orders/__fixtures__/orders';

const GREYED = 'opacity-60';
const money = (el: HTMLElement | null) => (el?.textContent ?? '').replace(/\s/g, ' ');

const renderList = (order: Order, mode: 'select' | 'summary' = 'select', selection = EMPTY_SELECTION) =>
  render(<RefundItemList order={order} selection={selection} mode={mode} />);

const itemCard = (name: string) => screen.getByRole('list', { name: `Units of ${name}` }).closest('li');
const unitRow = (unitId: string) => screen.getByText(unitId).closest('li');
const deliveryFeeCard = () => screen.getByText('Delivery fee').closest('li');

describe('RefundItemList', () => {
  it('greys out a fully refunded item card and its delivery fee', () => {
    renderList(refundedOrderFixture);

    expect(itemCard('Matcha Latte')).toHaveClass(GREYED);
    expect(deliveryFeeCard()).toHaveClass(GREYED);
  });

  it('does not grey out the units of a card that is already greyed out', () => {
    renderList(refundedOrderFixture);

    expect(unitRow(refundedOrderFixture.items[0].units[0].unitId)).not.toHaveClass(GREYED);
  });

  it('keeps cards with something left to refund white and greys out only their refunded units', () => {
    renderList(mixedOrderFixture);

    expect(itemCard('Iced Spanish Latte')).not.toHaveClass(GREYED);
    expect(itemCard('Butter Croissant')).not.toHaveClass(GREYED);
    expect(unitRow('L1-1')).toHaveClass(GREYED);
    expect(unitRow('L1-2')).not.toHaveClass(GREYED);
    expect(deliveryFeeCard()).not.toHaveClass(GREYED);
  });

  it('greys out a refunded add-on on a paid unit', () => {
    const [latte, ...rest] = mixedOrderFixture.items;
    const paidUnit = { ...latte.units[1], addons: [{ ...latte.units[1].addons[0], status: 'refunded' as const }] };
    renderList({ ...mixedOrderFixture, items: [{ ...latte, units: [latte.units[0], paidUnit] }, ...rest] });

    const addon = screen.getByRole('list', { name: 'Add-ons of L1-2' }).querySelector('li');
    expect(addon).toHaveClass(GREYED);
    expect(screen.getByRole('list', { name: 'Add-ons of L2-1' }).querySelector('li')).not.toHaveClass(GREYED);
  });

  it('never greys out the summary', () => {
    renderList(mixedOrderFixture, 'summary', { ...EMPTY_SELECTION, unitIds: ['L1-2'], deliveryFee: true });

    expect(itemCard('Iced Spanish Latte')).not.toHaveClass(GREYED);
    expect(unitRow('L1-2')).not.toHaveClass(GREYED);
    expect(deliveryFeeCard()).not.toHaveClass(GREYED);
  });

  it("shows each item's total price instead of the unit price", () => {
    renderList(mixedOrderFixture);

    // Butter Croissant: 3 × 7.90; Iced Spanish Latte: 2 × (13.90 + 2.00)
    expect(money(itemCard('Butter Croissant'))).toContain('MYR 23.70');
    expect(money(itemCard('Iced Spanish Latte'))).toContain('MYR 31.80');
    expect(screen.queryByText(/each/)).not.toBeInTheDocument();
  });

  it('shows only the amount being refunded per item in the summary', () => {
    renderList(mixedOrderFixture, 'summary', { ...EMPTY_SELECTION, unitIds: ['L3-1'], addonKeys: ['L2-1:A2'] });

    expect(money(itemCard('Butter Croissant'))).toContain('MYR 7.90');
    expect(money(itemCard('Butter Croissant'))).not.toContain('MYR 23.70');
    expect(money(itemCard('Hazelnut Americano with Oat Milk and Brown Sugar Syrup'))).toContain('MYR 1.50');
  });
});
