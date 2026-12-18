// Mirrors server/src/features/orders/orders.types.ts
export type PaymentStatus = 'paid' | 'refunded';

export type OrderStatus = 'completed' | 'partially_refunded' | 'refunded' | 'cancelled';

export interface Addon {
  addonId: string;
  name: string;
  unitPrice: number;
  status: PaymentStatus;
}

export interface OrderUnit {
  unitId: string;
  status: PaymentStatus;
  addons: Addon[];
}

export interface OrderItem {
  lineId: string;
  name: string;
  unitPrice: number;
  units: OrderUnit[];
}

export interface Order {
  orderId: string;
  status: OrderStatus;
  country: string;
  placedAt: string;
  currency: string;
  deliveryFee: number;
  deliveryFeeStatus: PaymentStatus;
  items: OrderItem[];
}
