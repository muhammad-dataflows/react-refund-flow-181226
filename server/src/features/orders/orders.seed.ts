import type { Order } from './orders.types.js';

/**
 * Mock seed data. The store starts from (and resets to) this list.
 * Never mutate it directly: the store works on a deep copy.
 */
export const ordersSeed: readonly Order[] = [
  {
    orderId: 'ORD-10482',
    status: 'completed',
    country: 'MY',
    placedAt: '2026-10-26T01:15:00Z',
    currency: 'MYR',
    deliveryFee: 5.0,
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
            addons: [{ addonId: 'A1', name: 'Extra Shot', unitPrice: 2.0, status: 'refunded' }],
          },
          {
            unitId: 'L1-2',
            status: 'paid',
            addons: [{ addonId: 'A1', name: 'Extra Shot', unitPrice: 2.0, status: 'paid' }],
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
              { addonId: 'A3', name: 'Brown Sugar Syrup', unitPrice: 1.0, status: 'paid' },
            ],
          },
          {
            unitId: 'L2-2',
            status: 'refunded',
            addons: [
              { addonId: 'A2', name: 'Oat Milk', unitPrice: 1.5, status: 'paid' },
              { addonId: 'A3', name: 'Brown Sugar Syrup', unitPrice: 1.0, status: 'paid' },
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
  },
  {
    orderId: 'ORD-10483',
    status: 'completed',
    country: 'MY',
    placedAt: '2026-10-26T03:42:00Z',
    currency: 'MYR',
    deliveryFee: 5.0,
    deliveryFeeStatus: 'paid',
    items: [
      {
        lineId: 'L1',
        name: 'Caramel Macchiato',
        unitPrice: 14.5,
        units: [
          {
            unitId: 'L1-1',
            status: 'paid',
            addons: [{ addonId: 'A4', name: 'Caramel Drizzle', unitPrice: 1.0, status: 'paid' }],
          },
        ],
      },
      {
        lineId: 'L2',
        name: 'Chocolate Muffin',
        unitPrice: 8.5,
        units: [
          { unitId: 'L2-1', status: 'paid', addons: [] },
          { unitId: 'L2-2', status: 'paid', addons: [] },
        ],
      },
    ],
  },
  {
    orderId: 'ORD-10484',
    status: 'refunded',
    country: 'MY',
    placedAt: '2026-10-27T08:05:00Z',
    currency: 'MYR',
    deliveryFee: 6.0,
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
          {
            unitId: 'L1-2',
            status: 'refunded',
            addons: [{ addonId: 'A2', name: 'Oat Milk', unitPrice: 1.5, status: 'refunded' }],
          },
        ],
      },
    ],
  },
  {
    orderId: 'ORD-10485',
    status: 'completed',
    country: 'SG',
    placedAt: '2026-10-28T02:30:00Z',
    currency: 'SGD',
    deliveryFee: 3.5,
    deliveryFeeStatus: 'paid',
    items: [
      {
        lineId: 'L1',
        name: 'Flat White',
        unitPrice: 6.2,
        units: [
          {
            unitId: 'L1-1',
            status: 'paid',
            addons: [{ addonId: 'A1', name: 'Extra Shot', unitPrice: 0.8, status: 'paid' }],
          },
          { unitId: 'L1-2', status: 'refunded', addons: [] },
        ],
      },
      {
        lineId: 'L2',
        name: 'Almond Croissant',
        unitPrice: 4.8,
        units: [{ unitId: 'L2-1', status: 'paid', addons: [] }],
      },
    ],
  },
  {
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
            addons: [
              { addonId: 'A5', name: 'Whipped Cream', unitPrice: 1.5, status: 'paid' },
              { addonId: 'A6', name: 'Less Ice', unitPrice: 0, status: 'paid' },
            ],
          },
        ],
      },
      {
        lineId: 'L2',
        name: 'Tuna Sandwich',
        unitPrice: 13.5,
        units: [
          { unitId: 'L2-1', status: 'paid', addons: [] },
          { unitId: 'L2-2', status: 'paid', addons: [] },
        ],
      },
    ],
  },
];
