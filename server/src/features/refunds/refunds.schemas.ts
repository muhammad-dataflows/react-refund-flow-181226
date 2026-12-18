import { z } from 'zod';
import { REFUND_CHANNELS, REFUND_REASONS } from './refunds.types.js';

export const REMARKS_MAX_LENGTH = 50;

const addonRefSchema = z.object({
  unitId: z.string().min(1),
  addonId: z.string().min(1),
});

export const refundRequestSchema = z
  .object({
    orderId: z.string().min(1),
    unitIds: z.array(z.string().min(1)).optional(),
    addons: z.array(addonRefSchema).optional(),
    deliveryFee: z.boolean().optional(),
    reason: z.enum(REFUND_REASONS),
    remarks: z.string().trim().max(REMARKS_MAX_LENGTH).optional(),
    channel: z.enum(REFUND_CHANNELS),
  })
  .refine((body) => body.reason !== 'other' || Boolean(body.remarks), {
    path: ['remarks'],
    message: 'remarks is required when reason is other',
  })
  // Remarks only mean something for "other"; drop them otherwise so they aren't stored by accident.
  .transform((body) => (body.reason === 'other' ? body : { ...body, remarks: undefined }));

export type RefundRequest = z.infer<typeof refundRequestSchema>;

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('; ');
}
