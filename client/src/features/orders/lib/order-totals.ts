import { fromCents, toCents } from '@/shared/lib/money';
import type { Order, OrderItem, OrderUnit } from '../types';

export function unitTotal(item: OrderItem, unit: OrderUnit): number {
  const cents = unit.addons.reduce((sum, addon) => sum + toCents(addon.unitPrice), toCents(item.unitPrice));
  return fromCents(cents);
}

export function itemTotal(item: OrderItem): number {
  return fromCents(item.units.reduce((sum, unit) => sum + toCents(unitTotal(item, unit)), 0));
}

/** Gross value as originally charged: refunded units, add-ons and delivery are still counted. */
export function orderTotal(order: Order): number {
  const items = order.items.reduce((sum, item) => sum + toCents(itemTotal(item)), 0);
  return fromCents(items + toCents(order.deliveryFee));
}

export function refundedTotal(order: Order): number {
  let cents = order.deliveryFeeStatus === 'refunded' ? toCents(order.deliveryFee) : 0;
  for (const item of order.items) {
    for (const unit of item.units) {
      if (unit.status === 'refunded') cents += toCents(item.unitPrice);
      for (const addon of unit.addons) if (addon.status === 'refunded') cents += toCents(addon.unitPrice);
    }
  }
  return fromCents(cents);
}

export function countUnits(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.units.length, 0);
}

export function countRefundedUnits(item: OrderItem): number {
  return item.units.filter((unit) => unit.status === 'refunded').length;
}
