import { z } from 'zod';

export const PAGE_SIZE_OPTIONS = [2, 5, 10, 20] as const;
export const DEFAULT_PAGE_SIZE = 5;

const STATUS_FILTERS = ['completed', 'refunded'] as const;
export type OrderStatusFilter = (typeof STATUS_FILTERS)[number];

export const orderListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce
    .number()
    .refine((n) => (PAGE_SIZE_OPTIONS as readonly number[]).includes(n))
    .catch(DEFAULT_PAGE_SIZE),
  status: z.enum(STATUS_FILTERS).optional().catch(undefined),
});

export type OrderListSearchParams = z.infer<typeof orderListParamsSchema>;

export function parseOrderListParams(searchParams: URLSearchParams): OrderListSearchParams {
  return orderListParamsSchema.parse({
    page: searchParams.get('page') ?? undefined,
    pageSize: searchParams.get('pageSize') ?? undefined,
    status: searchParams.get('status') ?? undefined,
  });
}
