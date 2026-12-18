import { describe, expect, it } from 'vitest';
import { labelOf } from '@/shared/api/types';
import { refundReasonOptions } from '@tests/features/refunds/__fixtures__/refund-options';

describe('labelOf', () => {
  it("returns the option's label", () => {
    expect(labelOf(refundReasonOptions, 'wrong_item')).toBe('Wrong Item');
  });

  it('falls back to the value while the options are not loaded yet', () => {
    expect(labelOf(undefined, 'wrong_item')).toBe('wrong_item');
  });
});
