import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/shared/api/http';
import { renderWithProviders } from '@/test/render';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the API status when the server is up', async () => {
    vi.spyOn(http, 'get').mockResolvedValue({ data: { status: 'ok' } });

    renderWithProviders(<HomePage />);

    expect(await screen.findByText('ok')).toBeInTheDocument();
  });

  it('shows unreachable when the request fails', async () => {
    vi.spyOn(http, 'get').mockRejectedValue(new Error('Network Error'));

    renderWithProviders(<HomePage />);

    expect(await screen.findByText('Unreachable')).toBeInTheDocument();
  });
});
