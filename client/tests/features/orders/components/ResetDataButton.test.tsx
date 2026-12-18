import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderListPage } from '@/features/orders/pages/OrderListPage';
import { http } from '@/shared/api/http';
import { orderFixture, pageOf } from '@tests/features/orders/__fixtures__/orders';
import { renderWithProviders } from '@tests/utils/render';

const setup = async () => {
  const user = userEvent.setup();
  const get = vi.spyOn(http, 'get').mockResolvedValue({ data: pageOf([orderFixture]) });
  const post = vi.spyOn(http, 'post').mockResolvedValue({ data: { data: [orderFixture] } });
  renderWithProviders(<OrderListPage />, { route: '/orders' });
  await screen.findByText('ORD-10482');
  await user.click(screen.getByRole('button', { name: 'Reset Data' }));
  const confirm = screen.getByRole('alertdialog', { name: 'Reset data' });
  return { user, get, post, confirm };
};

describe('ResetDataButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks for confirmation before resetting', async () => {
    const { post, confirm } = await setup();

    expect(confirm).toHaveTextContent('All refunds made so far will be removed.');
    expect(post).not.toHaveBeenCalled();
  });

  it('closes without resetting on Cancel', async () => {
    const { user, post, confirm } = await setup();

    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('resets the data, closes and reloads the orders', async () => {
    const { user, get, post, confirm } = await setup();
    const callsBefore = get.mock.calls.length;

    await user.click(within(confirm).getByRole('button', { name: 'Reset data' }));

    expect(post).toHaveBeenCalledWith('/orders/reset');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(callsBefore));
  });

  it('shows the API error and stays open', async () => {
    const { user, post, confirm } = await setup();
    post.mockRejectedValue(
      new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
        status: 500,
        data: { error: 'Server unavailable' },
      } as AxiosResponse),
    );

    await user.click(within(confirm).getByRole('button', { name: 'Reset data' }));

    expect(await within(confirm).findByRole('alert')).toHaveTextContent('Server unavailable');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});
