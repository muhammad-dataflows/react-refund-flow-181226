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

/** Exact copy of seed order ORD-10482: refunded and paid units, and a refunded unit whose add-ons are still paid. */
export const mixedOrderFixture: Order = {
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
      lineId: 'L2',
      name: 'Hazelnut Americano with Oat Milk and Brown Sugar Syrup',
      unitPrice: 11.9,
      units: [
        {
          unitId: 'L2-1',
          status: 'paid',
          addons: [
            { addonId: 'A2', name: 'Oat Milk', unitPrice: 1.5, status: 'paid' },
            { addonId: 'A3', name: 'Brown Sugar Syrup', unitPrice: 1, status: 'paid' },
          ],
        },
        {
          unitId: 'L2-2',
          status: 'refunded',
          addons: [
            { addonId: 'A2', name: 'Oat Milk', unitPrice: 1.5, status: 'paid' },
            { addonId: 'A3', name: 'Brown Sugar Syrup', unitPrice: 1, status: 'paid' },
          ],
        },
      ],
    },
    {
      lineId: 'L3',
      name: 'Butter Croissant',
      unitPrice: 7.9,
      units: [
        { unitId: 'L3-1', status: 'paid', addons: [] },
        { unitId: 'L3-2', status: 'paid', addons: [] },
        { unitId: 'L3-3', status: 'paid', addons: [] },
      ],
    },
  ],
};

export const refundedOrderFixture: Order = {
  orderId: 'ORD-10484',
  status: 'refunded',
  country: 'MY',
  placedAt: '2026-10-27T08:05:00Z',
  currency: 'MYR',
  deliveryFee: 6,
  deliveryFeeStatus: 'refunded',
  items: [
    {
      lineId: 'L1',
      name: 'Matcha Latte',
      unitPrice: 15.9,
      units: [
        {
          unitId: 'L1-1',
          status: 'refunded',
          addons: [{ addonId: 'A2', name: 'Oat Milk', unitPrice: 1.5, status: 'refunded' }],
        },
      ],
    },
  ],
};

export const freeDeliveryOrderFixture: Order = {
  orderId: 'ORD-10486',
  status: 'completed',
  country: 'MY',
  placedAt: '2026-10-29T11:20:00Z',
  currency: 'MYR',
  deliveryFee: 0,
  deliveryFeeStatus: 'paid',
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
