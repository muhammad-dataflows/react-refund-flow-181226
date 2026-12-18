import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/shared/api/http';
import { renderWithProviders } from '@tests/utils/render';
import { orderFixture, pageOf, secondOrderFixture } from '@tests/features/orders/__fixtures__/orders';
import { OrderListPage } from '@/features/orders/pages/OrderListPage';

const mockGet = () => vi.spyOn(http, 'get');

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

  it('shows the order summary with its gross total', async () => {
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });

    renderWithProviders(<OrderListPage />, { route: '/orders' });

    const trigger = await screen.findByRole('button', { name: /ORD-10482/ });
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

    await user.click(await screen.findByRole('button', { name: /ORD-10482/ }));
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

  it('loads each item icon from the API by item name', async () => {
    const user = userEvent.setup();
    mockGet().mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await user.click(await screen.findByRole('button', { name: /ORD-10482/ }));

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

  it('shows an error with a retry button', async () => {
    const user = userEvent.setup();
    const get = mockGet().mockRejectedValueOnce(new Error('Network Error')).mockResolvedValue({ data: pageOf([orderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load orders.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('ORD-10482')).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
  });
});
