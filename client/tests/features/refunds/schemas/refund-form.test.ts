import { describe, expect, it } from 'vitest';
import { refundFormSchema } from '@/features/refunds/schemas/refund-form';

const errorsOf = (input: object) => {
  const result = refundFormSchema.safeParse(input);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('refundFormSchema', () => {
  it('requires a reason and a channel', () => {
    expect(errorsOf({ reason: '', remarks: '', channel: '' })).toEqual({
      reason: 'Choose a reason',
      channel: 'Choose a refund channel',
    });
  });

  it('accepts a reason and channel without remarks', () => {
    expect(refundFormSchema.parse({ reason: 'late_delivery', remarks: '', channel: 'in_app_credit' })).toEqual({
      reason: 'late_delivery',
      remarks: '',
      channel: 'in_app_credit',
    });
  });

  it('requires remarks for "other", ignoring whitespace', () => {
    expect(errorsOf({ reason: 'other', remarks: '   ', channel: 'in_app_credit' })).toEqual({
      remarks: 'Add remarks when the reason is Other',
    });
  });

  it('limits remarks to 50 characters', () => {
    expect(errorsOf({ reason: 'other', remarks: 'x'.repeat(50), channel: 'in_app_credit' })).toEqual({});
    expect(errorsOf({ reason: 'other', remarks: 'x'.repeat(51), channel: 'in_app_credit' })).toHaveProperty('remarks');
  });

  it('rejects values that are not options', () => {
    expect(errorsOf({ reason: 'changed_mind', remarks: '', channel: 'cash' })).toHaveProperty('reason');
  });
});
