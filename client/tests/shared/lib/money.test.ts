import { describe, expect, it } from 'vitest';
import { fromCents, toCents } from '@/shared/lib/money';

describe('money', () => {
  it('converts to and from cents', () => {
    expect(toCents(13.9)).toBe(1390);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(fromCents(2370)).toBe(23.7);
  });
});
