import type { SelectOption } from '../../shared/options.js';
import { ORDER_STATUS_FILTERS } from './orders.schemas.js';

type OrderStatusFilter = (typeof ORDER_STATUS_FILTERS)[number];

const LABELS: Record<OrderStatusFilter, string> = {
  completed: 'Completed',
  refunded: 'Refunded',
};

export const ORDER_STATUS_OPTIONS: SelectOption<OrderStatusFilter>[] = ORDER_STATUS_FILTERS.map((value) => ({ value, label: LABELS[value] }));
