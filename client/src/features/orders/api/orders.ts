import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/http';
import type { Paginated } from '@/shared/api/types';
import type { Order } from '../types';

export interface OrderListParams {
  page: number;
  pageSize: number;
}

export const orderKeys = {
  all: ['orders'] as const,
  list: (params: OrderListParams) => [...orderKeys.all, 'list', params] as const,
};

export async function fetchOrders(params: OrderListParams): Promise<Paginated<Order>> {
  const { data } = await http.get<Paginated<Order>>('/orders', { params });
  return data;
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => fetchOrders(params),
    placeholderData: keepPreviousData,
  });
}
