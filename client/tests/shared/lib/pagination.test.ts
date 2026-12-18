import { describe, expect, it } from 'vitest';
import { getPageRange } from '@/shared/lib/pagination';

describe('getPageRange', () => {
  it('returns nothing when there are no pages', () => {
    expect(getPageRange(1, 0)).toEqual([]);
  });

  it('lists every page when there are few', () => {
    expect(getPageRange(1, 3)).toEqual([1, 2, 3]);
    expect(getPageRange(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('collapses the end when on an early page', () => {
    expect(getPageRange(1, 20)).toEqual([1, 2, 'ellipsis', 20]);
  });

  it('collapses both sides when in the middle', () => {
    expect(getPageRange(10, 20)).toEqual([1, 'ellipsis', 9, 10, 11, 'ellipsis', 20]);
  });

  it('collapses the start when on a late page', () => {
    expect(getPageRange(20, 20)).toEqual([1, 'ellipsis', 19, 20]);
  });
});
