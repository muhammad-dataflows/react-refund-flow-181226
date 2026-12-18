import { z } from 'zod';
import { REFUND_CHANNELS, REFUND_REASONS } from '../types';

export const REMARKS_MAX_LENGTH = 50;

export const refundFormSchema = z
  .object({
    reason: z.string().min(1, 'Choose a reason').pipe(z.enum(REFUND_REASONS)),
    remarks: z.string().trim().max(REMARKS_MAX_LENGTH, `Use ${REMARKS_MAX_LENGTH} characters or fewer`),
    channel: z.string().min(1, 'Choose a refund channel').pipe(z.enum(REFUND_CHANNELS)),
  })
  .refine((form) => form.reason !== 'other' || form.remarks.length > 0, {
    path: ['remarks'],
    message: 'Add remarks when the reason is Other',
  });

export type RefundFormInput = z.input<typeof refundFormSchema>;
export type RefundFormValues = z.output<typeof refundFormSchema>;

export const REFUND_FORM_DEFAULTS: RefundFormInput = { reason: '', remarks: '', channel: '' };
