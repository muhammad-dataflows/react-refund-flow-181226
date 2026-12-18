import type { SelectOption } from '../../shared/options.js';
import { REFUND_CHANNELS, REFUND_REASONS, type RefundChannel, type RefundReason } from './refunds.types.js';

const REASON_LABELS: Record<RefundReason, string> = {
  wrong_item: 'Wrong Item',
  missing_item: 'Missing Item',
  quality_issue: 'Quality Issue',
  late_delivery: 'Late Delivery',
  other: 'Other',
};

const CHANNEL_LABELS: Record<RefundChannel, string> = {
  original_payment_method: 'Original Payment Method',
  in_app_credit: 'In-App Credit',
};

export const REFUND_REASON_OPTIONS: SelectOption<RefundReason>[] = REFUND_REASONS.map((value) => ({ value, label: REASON_LABELS[value] }));

export const REFUND_CHANNEL_OPTIONS: SelectOption<RefundChannel>[] = REFUND_CHANNELS.map((value) => ({ value, label: CHANNEL_LABELS[value] }));
