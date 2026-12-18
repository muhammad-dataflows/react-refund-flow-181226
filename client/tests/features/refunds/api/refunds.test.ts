import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchRefundChannels, fetchRefundReasons } from '@/features/refunds/api/refunds';
import { http } from '@/shared/api/http';
import { refundChannelOptions, refundReasonOptions } from '@tests/features/refunds/__fixtures__/refund-options';

describe('refund option requests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetchRefundReasons reads GET /refunds/reasons', async () => {
    const get = vi.spyOn(http, 'get').mockResolvedValue({ data: { data: refundReasonOptions } });

    expect(await fetchRefundReasons()).toEqual(refundReasonOptions);
    expect(get).toHaveBeenCalledWith('/refunds/reasons');
  });

  it('fetchRefundChannels reads GET /refunds/channels', async () => {
    const get = vi.spyOn(http, 'get').mockResolvedValue({ data: { data: refundChannelOptions } });

    expect(await fetchRefundChannels()).toEqual(refundChannelOptions);
    expect(get).toHaveBeenCalledWith('/refunds/channels');
  });
});
