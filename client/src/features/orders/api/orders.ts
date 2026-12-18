import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/http';
import type { Paginated, SelectOption } from '@/shared/api/types';
import type { OrderStatusFilter } from '../schemas/order-list-params';
import type { Order } from '../types';

export interface OrderListParams {
  page: number;
  pageSize: number;
  status?: OrderStatusFilter;
}

export const orderKeys = {
  all: ['orders'] as const,
  list: (params: OrderListParams) => [...orderKeys.all, 'list', params] as const,
};

export async function fetchOrders(params: OrderListParams): Promise<Paginated<Order>> {
  const { status, ...pagination } = params;
  const { data } = await http.get<Paginated<Order>>('/orders', { params: status ? { ...pagination, status } : pagination });
  return data;
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => fetchOrders(params),
    placeholderData: keepPreviousData,
  });
}

export async function resetOrders(): Promise<Order[]> {
  const { data } = await http.post<{ data: Order[] }>('/orders/reset');
  return data.data;
}

export function useResetOrders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetOrders,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  });
}

export const orderStatusKeys = ['order-statuses'] as const;

export async function fetchOrderStatuses(): Promise<SelectOption<OrderStatusFilter>[]> {
  const { data } = await http.get<{ data: SelectOption<OrderStatusFilter>[] }>('/orders/statuses');
  return data.data;
}

export const useOrderStatuses = () =>
  useQuery({ queryKey: orderStatusKeys, queryFn: fetchOrderStatuses, staleTime: Infinity });
