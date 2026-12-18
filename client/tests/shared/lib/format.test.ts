import { describe, expect, it } from 'vitest';
import { formatDateTime, formatMoney } from '@/shared/lib/format';

// Intl separates the currency code with a non-breaking space.
const normalize = (s: string) => s.replace(/\s/g, ' ');

describe('formatMoney', () => {
  it('formats with two decimals and the currency code', () => {
    expect(normalize(formatMoney(13.9, 'MYR'))).toBe('MYR 13.90');
    expect(normalize(formatMoney(0, 'SGD'))).toBe('SGD 0.00');
  });
});

describe('formatDateTime', () => {
  it('includes the date', () => {
    expect(formatDateTime('2026-10-26T01:15:00Z')).toMatch(/Oct 2[56], 2026/);
  });
});
