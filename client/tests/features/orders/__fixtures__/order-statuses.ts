import type { OrderStatusFilter } from '@/features/orders/schemas/order-list-params';
import type { SelectOption } from '@/shared/api/types';

/** Same as GET /api/orders/statuses. */
export const orderStatusOptions: SelectOption<OrderStatusFilter>[] = [
  { value: 'completed', label: 'Completed' },
  { value: 'refunded', label: 'Refunded' },
];
