import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/http';

export interface HealthResponse {
  status: 'ok';
}

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await http.get<HealthResponse>('/health');
  return data;
}

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: fetchHealth });
}
