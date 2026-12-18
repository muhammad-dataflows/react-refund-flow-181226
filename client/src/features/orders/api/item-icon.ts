import { http } from '@/shared/api/http';

export function itemIconUrl(name: string): string {
  return `${http.defaults.baseURL ?? ''}/icons/${encodeURIComponent(name)}`;
}
