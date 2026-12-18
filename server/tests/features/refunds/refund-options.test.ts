import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { REFUND_CHANNELS, REFUND_REASONS } from '@/features/refunds/refunds.types.js';

const app = createApp();

describe('refund options API', () => {
  it('GET /api/refunds/reasons lists every reason with its label', async () => {
    const res = await request(app).get('/api/refunds/reasons');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [
        { value: 'wrong_item', label: 'Wrong Item' },
        { value: 'missing_item', label: 'Missing Item' },
        { value: 'quality_issue', label: 'Quality Issue' },
        { value: 'late_delivery', label: 'Late Delivery' },
        { value: 'other', label: 'Other' },
      ],
    });
  });

  it('GET /api/refunds/channels lists every channel with its label', async () => {
    const res = await request(app).get('/api/refunds/channels');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [
        { value: 'original_payment_method', label: 'Original Payment Method' },
        { value: 'in_app_credit', label: 'In-App Credit' },
      ],
    });
  });

  it('offers exactly the values POST /api/refunds accepts', async () => {
    const reasons = (await request(app).get('/api/refunds/reasons')).body.data.map((o: { value: string }) => o.value);
    const channels = (await request(app).get('/api/refunds/channels')).body.data.map((o: { value: string }) => o.value);

    expect(reasons).toEqual([...REFUND_REASONS]);
    expect(channels).toEqual([...REFUND_CHANNELS]);
  });
});
