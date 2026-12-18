import { describe, expect, it } from 'vitest';
import { DEFAULT_PAGE_SIZE, parseOrderListParams } from '@/features/orders/schemas/order-list-params';

const parse = (query: string) => parseOrderListParams(new URLSearchParams(query));

describe('parseOrderListParams', () => {
  it('uses defaults when empty', () => {
    expect(parse('')).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE, status: undefined });
  });

  it('reads valid values', () => {
    expect(parse('page=3&pageSize=10&status=refunded')).toEqual({ page: 3, pageSize: 10, status: 'refunded' });
  });

  it.each(['page=0', 'page=-1', 'page=abc', 'page=1.5'])('falls back to page 1 for %s', (q) => {
    expect(parse(q).page).toBe(1);
  });

  it.each(['pageSize=7', 'pageSize=abc', 'pageSize=1000'])('falls back to the default page size for %s', (q) => {
    expect(parse(q).pageSize).toBe(DEFAULT_PAGE_SIZE);
  });

  it.each(['completed', 'refunded'])('reads status=%s', (status) => {
    expect(parse(`status=${status}`).status).toBe(status);
  });

  it.each(['', 'status=all', 'status=cancelled', 'status=abc'])('shows every status for "%s"', (q) => {
    expect(parse(q).status).toBeUndefined();
  });
});
