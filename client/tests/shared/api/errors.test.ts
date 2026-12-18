import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorMessage } from '@/shared/api/errors';

const apiError = (data: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, { data, status: 409 } as AxiosResponse);

describe('getErrorMessage', () => {
  it('uses the API error message', () => {
    expect(getErrorMessage(apiError({ error: 'Unit L1-2 is already refunded' }))).toBe('Unit L1-2 is already refunded');
  });

  it('falls back for other errors', () => {
    expect(getErrorMessage(apiError('nope'))).toBe('Something went wrong. Please try again.');
    expect(getErrorMessage(new Error('Network Error'), 'Offline')).toBe('Offline');
  });
});
