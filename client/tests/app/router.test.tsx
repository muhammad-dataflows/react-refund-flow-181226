import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { orderFixture, pageOf } from '@tests/features/orders/__fixtures__/orders';
import { http } from '@/shared/api/http';
import { routes } from '@/app/router';

const renderAt = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

describe('router', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['/', '/unknown/path'])('redirects %s to the order list', async (path) => {
    vi.spyOn(http, 'get').mockResolvedValue({ data: pageOf([orderFixture]) });

    const router = renderAt(path);

    expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/orders');
  });
});
