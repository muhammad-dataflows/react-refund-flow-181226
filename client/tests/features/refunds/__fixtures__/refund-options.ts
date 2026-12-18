import type { RefundChannel, RefundReason } from '@/features/refunds/types';
import type { SelectOption } from '@/shared/api/types';

/** Same as GET /api/refunds/reasons. */
export const refundReasonOptions: SelectOption<RefundReason>[] = [
  { value: 'wrong_item', label: 'Wrong Item' },
  { value: 'missing_item', label: 'Missing Item' },
  { value: 'quality_issue', label: 'Quality Issue' },
  { value: 'late_delivery', label: 'Late Delivery' },
  { value: 'other', label: 'Other' },
];

/** Same as GET /api/refunds/channels. */
export const refundChannelOptions: SelectOption<RefundChannel>[] = [
  { value: 'original_payment_method', label: 'Original Payment Method' },
  { value: 'in_app_credit', label: 'In-App Credit' },
];
