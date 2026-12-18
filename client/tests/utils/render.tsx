import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { orderStatusKeys } from '@/features/orders/api/orders';
import { refundOptionKeys } from '@/features/refunds/api/refunds';
import { Toaster } from '@/shared/components/Toaster';
import { orderStatusOptions } from '@tests/features/orders/__fixtures__/order-statuses';
import { refundChannelOptions, refundReasonOptions } from '@tests/features/refunds/__fixtures__/refund-options';

interface RenderOptions {
  route?: string;
  /** Pre-load the select options (statuses, reasons, channels) so tests don't have to mock those requests. */
  seedOptions?: boolean;
}

export function renderWithProviders(ui: ReactElement, { route = '/', seedOptions = true }: RenderOptions = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seedOptions) {
    client.setQueryData(orderStatusKeys, orderStatusOptions);
    client.setQueryData(refundOptionKeys.reasons, refundReasonOptions);
    client.setQueryData(refundOptionKeys.channels, refundChannelOptions);
  }
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      <Toaster />
    </QueryClientProvider>,
  );
}
