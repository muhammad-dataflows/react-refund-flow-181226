export const REFUND_REASONS = ['wrong_item', 'missing_item', 'quality_issue', 'late_delivery', 'other'] as const;
export const REFUND_CHANNELS = ['original_payment_method', 'in_app_credit'] as const;

export type RefundReason = (typeof REFUND_REASONS)[number];
export type RefundChannel = (typeof REFUND_CHANNELS)[number];

export interface AddonRef {
  unitId: string;
  addonId: string;
}

/** All three keys omitted means a full refund. */
export interface RefundSelection {
  unitIds?: string[];
  addons?: AddonRef[];
  deliveryFee?: boolean;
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
