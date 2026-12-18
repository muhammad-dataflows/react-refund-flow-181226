import { describe, expect, it } from 'vitest';
import { paginate, paginationQuerySchema } from '@/shared/pagination.js';

const items = [1, 2, 3, 4, 5];

describe('paginate', () => {
  it('returns the requested page with meta', () => {
    expect(paginate(items, { page: 2, pageSize: 2 })).toEqual({
      data: [3, 4],
      meta: { page: 2, pageSize: 2, total: 5, totalPages: 3 },
    });
  });

  it('returns a partial last page', () => {
    expect(paginate(items, { page: 3, pageSize: 2 }).data).toEqual([5]);
  });

  it('returns an empty page past the end', () => {
    expect(paginate(items, { page: 9, pageSize: 2 }).data).toEqual([]);
  });

  it('handles an empty list', () => {
    expect(paginate([], { page: 1, pageSize: 10 }).meta).toEqual({
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
    });
  });
});

describe('paginationQuerySchema', () => {
  it('applies defaults', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, pageSize: 10 });
  });

  it('coerces query strings', () => {
    expect(paginationQuerySchema.parse({ page: '3', pageSize: '5' })).toEqual({ page: 3, pageSize: 5 });
  });

  it.each([{ page: '0' }, { page: 'abc' }, { pageSize: '101' }, { pageSize: '1.5' }])(
    'rejects %o',
    (query) => {
      expect(paginationQuerySchema.safeParse(query).success).toBe(false);
    },
  );
});
