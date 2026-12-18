import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/pagination.js';

export const ORDER_STATUS_FILTERS = ['completed', 'refunded'] as const;

export const orderListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(ORDER_STATUS_FILTERS).optional(),
});
