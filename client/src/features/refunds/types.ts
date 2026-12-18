// Mirrors server/src/features/refunds/refunds.types.ts
import type { Order } from '@/features/orders/types';

export const REFUND_REASONS = ['wrong_item', 'missing_item', 'quality_issue', 'late_delivery', 'other'] as const;
export const REFUND_CHANNELS = ['original_payment_method', 'in_app_credit'] as const;

export type RefundReason = (typeof REFUND_REASONS)[number];
export type RefundChannel = (typeof REFUND_CHANNELS)[number];

export interface AddonRef {
  unitId: string;
  addonId: string;
}

/** Sending only orderId (no unitIds, addons or deliveryFee) asks for a full refund. */
export interface RefundRequest {
  orderId: string;
  unitIds?: string[];
  addons?: AddonRef[];
  deliveryFee?: boolean;
  reason: RefundReason;
  remarks?: string;
  channel: RefundChannel;
}

export interface Refund {
  refundId: string;
  orderId: string;
  type: 'full' | 'partial';
  unitIds: string[];
  addons: AddonRef[];
  deliveryFee: boolean;
  amount: number;
  currency: string;
  reason: RefundReason;
  remarks?: string;
  channel: RefundChannel;
  createdAt: string;
}

export interface CreateRefundResult {
  refund: Refund;
  order: Order;
}
