import type { Paginated } from '@/shared/api/types';
import type { Order } from '@/features/orders/types';

export const orderFixture: Order = {
  orderId: 'ORD-10482',
  status: 'completed',
  country: 'MY',
  placedAt: '2026-10-26T01:15:00Z',
  currency: 'MYR',
  deliveryFee: 5,
  deliveryFeeStatus: 'paid',
  items: [
    {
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
    },
    {
      lineId: 'L3',
      name: 'Butter Croissant',
      unitPrice: 7.9,
      units: [{ unitId: 'L3-1', status: 'paid', addons: [] }],
    },
  ],
};

export const secondOrderFixture: Order = {
  ...orderFixture,
  orderId: 'ORD-10483',
  items: [{ lineId: 'L1', name: 'Caramel Macchiato', unitPrice: 14.5, units: [{ unitId: 'L1-1', status: 'paid', addons: [] }] }],
};

export function pageOf(data: Order[], meta: Partial<Paginated<Order>['meta']> = {}): Paginated<Order> {
  return { data, meta: { page: 1, pageSize: 5, total: data.length, totalPages: 1, ...meta } };
}
