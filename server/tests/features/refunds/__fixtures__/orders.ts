import type { Order } from '@/features/orders/orders.types.js';

/** Everything refunded, including the delivery fee. */
export const fullyRefundedOrder: Order = {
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
};

/** Free delivery (fee 0) and a zero-priced add-on. */
export const freeDeliveryOrder: Order = {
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
};
