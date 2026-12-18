import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/shared/api/http';
import { renderWithProviders } from '@tests/utils/render';
import { orderFixture, pageOf, refundedOrderFixture, secondOrderFixture } from '@tests/features/orders/__fixtures__/orders';
import { OrderListPage } from '@/features/orders/pages/OrderListPage';

const mockGet = () => vi.spyOn(http, 'get');

const apiError = (message: string) =>
  new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status: 500,
    data: { error: message },
  } as AxiosResponse);

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe('OrderListPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requests the first page with the default page size', async () => {
    const get = mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });

    renderWithProviders(<OrderListPage />, { route: '/orders' });

    expect(await screen.findByText('ORD-10482')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/orders', { params: { page: 1, pageSize: 5 } });
  });

  it('reads page and pageSize from the URL', async () => {
    const get = mockGet().mockResolvedValue({ data: pageOf([orderFixture], { page: 2, pageSize: 2, total: 3, totalPages: 2 }) });

    renderWithProviders(<OrderListPage />, { route: '/orders?page=2&pageSize=2' });

    await screen.findByText('ORD-10482');
    expect(get).toHaveBeenCalledWith('/orders', { params: { page: 2, pageSize: 2 } });
  });

  it('adds a Partial refund badge to a completed order with refunds', async () => {
    mockGet().mockResolvedValue({ data: pageOf([orderFixture, secondOrderFixture]) });

    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const first = await screen.findByRole('button', { name: /^ORD-10482/ });
    const second = screen.getByRole('button', { name: /^ORD-10483/ });
    expect(within(first).getByText('Completed')).toBeInTheDocument();
    expect(within(first).getByText('Partial refund')).toBeInTheDocument();
    expect(within(second).queryByText('Partial refund')).not.toBeInTheDocument();
  });

  it('shows only the Refunded badge for a fully refunded order', async () => {
    mockGet().mockResolvedValue({ data: pageOf([refundedOrderFixture]) });

    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const card = await screen.findByRole('button', { name: /^ORD-10484/ });
    expect(within(card).getByText('Refunded')).toBeInTheDocument();
    expect(within(card).queryByText('Partial refund')).not.toBeInTheDocument();
  });

  it('shows the refunded amount below the total in red', async () => {
    mockGet().mockResolvedValue({ data: pageOf([orderFixture, secondOrderFixture]) });

    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const refunded = await screen.findByText(/Refunded\)$/);
    expect(refunded.textContent?.replace(/\s/g, ' ')).toBe('(MYR 15.90 Refunded)');
    expect(refunded).toHaveClass('text-rose-600');
    expect(screen.getAllByText(/Refunded\)$/)).toHaveLength(1);
  });

  it('shows the order summary with its gross total', async () => {
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });

    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const trigger = await screen.findByRole('button', { name: /^ORD-10482/ });
    // 13.90*2 + 2*2 + 7.90 + 5.00 delivery
    expect(trigger).toHaveTextContent('MYR 44.70');
    expect(trigger).toHaveTextContent('2 items');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('expands an order to show items, then an item to show its units', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    expect(screen.queryByText('Iced Spanish Latte')).not.toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: /^ORD-10482/ }));
    const items = screen.getByRole('list', { name: 'Items of ORD-10482' });
    expect(within(items).getByText('Iced Spanish Latte')).toBeInTheDocument();
    expect(within(items).getByText('Butter Croissant')).toBeInTheDocument();
    expect(screen.getByText('Delivery fee')).toBeInTheDocument();
    expect(screen.queryByText('L1-1')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Iced Spanish Latte/ }));
    const units = screen.getByRole('list', { name: 'Units of Iced Spanish Latte' });
    expect(within(units).getByText('L1-1')).toBeInTheDocument();
    expect(within(units).getByText('L1-2')).toBeInTheDocument();
    expect(within(units).getAllByText('Extra Shot')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /Iced Spanish Latte/ }));
    expect(screen.queryByText('L1-1')).not.toBeInTheDocument();
  });

  it('shows how many units are refunded when only some of an item is refunded', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /^ORD-10482/ }));
    const latte = screen.getByRole('button', { name: /Iced Spanish Latte/ });

    expect(latte).toHaveTextContent('· 1 refunded');
    expect(within(latte).queryByText('Refunded')).not.toBeInTheDocument();
  });

  it('shows a Refunded badge instead of the count when every unit of an item is refunded', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([refundedOrderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /^ORD-10484/ }));
    const matcha = screen.getByRole('button', { name: /Matcha Latte/ });

    expect(within(matcha).getByText('Refunded')).toBeInTheDocument();
    expect(matcha).not.toHaveTextContent(/\d refunded/);
  });

  it('greys out a refunded order card and keeps other cards active', async () => {
    mockGet().mockResolvedValue({ data: pageOf([refundedOrderFixture, orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const refunded = await screen.findByRole('button', { name: /^ORD-10484/ });
    const active = screen.getByRole('button', { name: /^ORD-10482/ });

    expect(refunded).toHaveClass('opacity-60');
    expect(refunded.closest('li')).toHaveClass('bg-slate-100');
    expect(active).not.toHaveClass('opacity-60');
    expect(active.closest('li')).toHaveClass('bg-white');
    expect(screen.getByRole('button', { name: 'Refund ORD-10482' })).toBeInTheDocument();
  });

  it('greys out a fully refunded item and keeps other items active', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([refundedOrderFixture, orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /^ORD-10484/ }));
    await user.click(screen.getByRole('button', { name: /^ORD-10482/ }));

    expect(screen.getByRole('button', { name: /Matcha Latte/ }).closest('li')).toHaveClass('opacity-60');
    expect(screen.getByRole('button', { name: /Iced Spanish Latte/ }).closest('li')).not.toHaveClass('opacity-60');
    expect(screen.getByRole('button', { name: /Butter Croissant/ }).closest('li')).not.toHaveClass('opacity-60');

    const [refundedFee, paidFee] = screen.getAllByText('Delivery fee').map((label) => label.parentElement);
    expect(refundedFee).toHaveClass('opacity-60');
    expect(paidFee).not.toHaveClass('opacity-60');
  });

  it('greys out refunded units and keeps paid units white', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /^ORD-10482/ }));
    await user.click(screen.getByRole('button', { name: /Iced Spanish Latte/ }));
    const units = screen.getByRole('list', { name: 'Units of Iced Spanish Latte' });

    expect(within(units).getByText('L1-1').closest('li')).toHaveClass('opacity-60', 'bg-slate-100');
    expect(within(units).getByText('L1-2').closest('li')).not.toHaveClass('opacity-60');
    expect(within(units).getByText('L1-2').closest('li')).toHaveClass('bg-white');
  });

  it('greys out a refunded add-on on a paid unit', async () => {
    const user = userEvent.setup();
    const [latte, croissant] = orderFixture.items;
    const paidUnit = { ...latte.units[1], addons: [{ ...latte.units[1].addons[0], status: 'refunded' as const }] };
    const order = { ...orderFixture, items: [{ ...latte, units: [latte.units[0], paidUnit] }, croissant] };
    mockGet().mockResolvedValue({ data: pageOf([order]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /^ORD-10482/ }));
    await user.click(screen.getByRole('button', { name: /Iced Spanish Latte/ }));

    const refundedAddon = within(screen.getByRole('list', { name: 'Add-ons of L1-2' })).getByText('Extra Shot').closest('li');
    const addonOfRefundedUnit = within(screen.getByRole('list', { name: 'Add-ons of L1-1' })).getByText('Extra Shot').closest('li');
    expect(refundedAddon).toHaveClass('opacity-60');
    expect(addonOfRefundedUnit).not.toHaveClass('opacity-60');
  });

  it('loads each item icon from the API by item name', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /^ORD-10482/ }));

    const icon = screen.getByRole('button', { name: /Butter Croissant/ }).querySelector('img');
    expect(icon).toHaveAttribute('src', '/api/icons/Butter%20Croissant');
    expect(icon).toHaveAttribute('alt', '');
  });

  it('moves to the next page', async () => {
    const user = userEvent.setup();
    const get = mockGet().mockImplementation(async (_url, config) => {
      const page = (config?.params as { page: number }).page;
      const order = page === 1 ? orderFixture : secondOrderFixture;
      return { data: pageOf([order], { page, pageSize: 5, total: 6, totalPages: 2 }) };
    });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await screen.findByText('ORD-10482');
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('ORD-10483')).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith('/orders', { params: { page: 2, pageSize: 5 } });
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  });

  it('goes back to page 1 when the page size changes', async () => {
    const user = userEvent.setup();
    const get = mockGet().mockResolvedValue({ data: pageOf([orderFixture], { page: 2, total: 6, totalPages: 2 }) });
    renderWithProviders(<OrderListPage />, { route: '/orders?page=2&pageSize=5' });

    await screen.findByText('ORD-10482');
    await user.selectOptions(screen.getByLabelText('Per page'), '10');

    expect(get).toHaveBeenLastCalledWith('/orders', { params: { page: 1, pageSize: 10 } });
  });

  it('shows an empty state past the last page', async () => {
    mockGet().mockResolvedValue({ data: pageOf([], { page: 9, total: 5, totalPages: 1 }) });

    renderWithProviders(<OrderListPage />, { route: '/orders?page=9' });

    expect(await screen.findByText('No orders on this page.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to the first page' })).toBeInTheDocument();
  });

  it('shows all statuses by default', async () => {
    const get = mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await screen.findByText('ORD-10482');
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('all');
    expect(get).toHaveBeenCalledWith('/orders', { params: { page: 1, pageSize: 5 } });
  });

  it('filters by status, going back to page 1', async () => {
    const user = userEvent.setup();
    const get = mockGet().mockResolvedValue({ data: pageOf([orderFixture], { page: 2, pageSize: 5, total: 6, totalPages: 2 }) });
    renderWithProviders(<OrderListPage />, { route: '/orders?page=2' });

    await screen.findByText('ORD-10482');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Refunded');

    expect(get).toHaveBeenLastCalledWith('/orders', { params: { page: 1, pageSize: 5, status: 'refunded' } });
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('refunded');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'All');
    expect(get).toHaveBeenLastCalledWith('/orders', { params: { page: 1, pageSize: 5 } });
  });

  it('reads the status from the URL and keeps it when changing page', async () => {
    const user = userEvent.setup();
    const get = mockGet().mockResolvedValue({ data: pageOf([orderFixture], { page: 1, pageSize: 5, total: 6, totalPages: 2 }) });
    renderWithProviders(<OrderListPage />, { route: '/orders?status=completed' });

    await screen.findByText('ORD-10482');
    expect(get).toHaveBeenCalledWith('/orders', { params: { page: 1, pageSize: 5, status: 'completed' } });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(get).toHaveBeenLastCalledWith('/orders', { params: { page: 2, pageSize: 5, status: 'completed' } });
  });

  it('says when no orders have the chosen status and offers to show all', async () => {
    const user = userEvent.setup();
    const get = mockGet().mockResolvedValue({ data: pageOf([], { page: 1, pageSize: 5, total: 0, totalPages: 0 }) });
    renderWithProviders(<OrderListPage />, { route: '/orders?status=refunded' });

    expect(await screen.findByText('No refunded orders.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all orders' }));

    expect(get).toHaveBeenLastCalledWith('/orders', { params: { page: 1, pageSize: 5 } });
  });

  it('shows a loading state while the first page loads', async () => {
    const response = deferred<{ data: ReturnType<typeof pageOf> }>();
    mockGet().mockReturnValue(response.promise);
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    expect(screen.getByRole('status', { name: 'Loading orders' })).toHaveTextContent('Loading orders…');

    response.resolve({ data: pageOf([orderFixture]) });
    expect(await screen.findByText('ORD-10482')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Loading orders' })).not.toBeInTheDocument();
  });

  it('shows a loading indicator while the next page loads', async () => {
    const user = userEvent.setup();
    const nextPage = deferred<{ data: ReturnType<typeof pageOf> }>();
    mockGet()
      .mockResolvedValueOnce({ data: pageOf([orderFixture], { page: 1, pageSize: 5, total: 6, totalPages: 2 }) })
      .mockReturnValueOnce(nextPage.promise);
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await screen.findByText('ORD-10482');
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.getByText('ORD-10482')).toBeInTheDocument();

    nextPage.resolve({ data: pageOf([secondOrderFixture], { page: 2, pageSize: 5, total: 6, totalPages: 2 }) });
    expect(await screen.findByText('ORD-10483')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it("shows the API's error message with a retry button", async () => {
    const user = userEvent.setup();
    const get = mockGet()
      .mockRejectedValueOnce(apiError('Order service is unavailable'))
      .mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load orders.');
    expect(alert).toHaveTextContent('Order service is unavailable');
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('ORD-10482')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('falls back to a generic message when the server cannot be reached', async () => {
    mockGet().mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'));
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again.');
  });

  it('keeps the loaded orders and shows an error when a refresh fails', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValueOnce({ data: pageOf([orderFixture]) }).mockRejectedValue(apiError('Order service is unavailable'));
    vi.spyOn(http, 'post').mockResolvedValue({ data: { data: [orderFixture] } });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await screen.findByText('ORD-10482');
    await user.click(screen.getByRole('button', { name: 'Reset Data' }));
    await user.click(screen.getByRole('button', { name: 'Reset data' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not refresh orders. Showing the last loaded data.');
    expect(alert).toHaveTextContent('Order service is unavailable');
    await waitFor(() => expect(screen.getByText('ORD-10482')).toBeInTheDocument());
  });
});
