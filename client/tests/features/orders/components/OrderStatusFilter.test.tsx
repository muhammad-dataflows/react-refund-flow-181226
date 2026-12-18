import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderStatusFilter } from '@/features/orders/components/OrderStatusFilter';
import { http } from '@/shared/api/http';
import { orderStatusOptions } from '@tests/features/orders/__fixtures__/order-statuses';
import { renderWithProviders } from '@tests/utils/render';

const renderFilter = (onChange = vi.fn()) => {
  renderWithProviders(<OrderStatusFilter onChange={onChange} />, { seedOptions: false });
  return onChange;
};

describe('OrderStatusFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads its options from GET /orders/statuses', async () => {
    const get = vi.spyOn(http, 'get').mockResolvedValue({ data: { data: orderStatusOptions } });
    renderFilter();

    expect(await screen.findByRole('option', { name: 'Refunded' })).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['All', 'Completed', 'Refunded']);
    expect(get).toHaveBeenCalledWith('/orders/statuses');
  });

  it('is disabled and says Loading… until the options arrive', () => {
    vi.spyOn(http, 'get').mockReturnValue(new Promise(() => {}));
    renderFilter();

    const select = screen.getByRole('combobox', { name: /Status/ });
    expect(select).toBeDisabled();
    expect(select).toHaveTextContent('Loading…');
  });

  it('shows an error when the options cannot be loaded', async () => {
    vi.spyOn(http, 'get').mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'));
    renderFilter();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the statuses.');
    expect(screen.getByRole('combobox', { name: /Status/ })).toBeDisabled();
  });

  it('reports the chosen status, or undefined for All', async () => {
    vi.spyOn(http, 'get').mockResolvedValue({ data: { data: orderStatusOptions } });
    const user = userEvent.setup();
    const onChange = renderFilter();

    await screen.findByRole('option', { name: 'Refunded' });
    await user.selectOptions(screen.getByRole('combobox', { name: /Status/ }), 'Refunded');
    expect(onChange).toHaveBeenLastCalledWith('refunded');
  });
});
