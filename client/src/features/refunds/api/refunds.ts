import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orderKeys } from '@/features/orders/api/orders';
import { http } from '@/shared/api/http';
import type { SelectOption } from '@/shared/api/types';
import type { CreateRefundResult, RefundChannel, RefundReason, RefundRequest } from '../types';

export async function createRefund(body: RefundRequest): Promise<CreateRefundResult> {
  const { data } = await http.post<{ data: CreateRefundResult }>('/refunds', body);
  return data.data;
}

export function useCreateRefund() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createRefund,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  });
}

export const refundOptionKeys = {
  reasons: ['refund-reasons'] as const,
  channels: ['refund-channels'] as const,
};

export async function fetchRefundReasons(): Promise<SelectOption<RefundReason>[]> {
  const { data } = await http.get<{ data: SelectOption<RefundReason>[] }>('/refunds/reasons');
  return data.data;
}

export async function fetchRefundChannels(): Promise<SelectOption<RefundChannel>[]> {
  const { data } = await http.get<{ data: SelectOption<RefundChannel>[] }>('/refunds/channels');
  return data.data;
}

export const useRefundReasons = () =>
  useQuery({ queryKey: refundOptionKeys.reasons, queryFn: fetchRefundReasons, staleTime: Infinity });

export const useRefundChannels = () =>
  useQuery({ queryKey: refundOptionKeys.channels, queryFn: fetchRefundChannels, staleTime: Infinity });
