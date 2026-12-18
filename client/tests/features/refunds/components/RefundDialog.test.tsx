import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderListPage } from '@/features/orders/pages/OrderListPage';
import { useRefundStore } from '@/features/refunds/store/refund-store';
import { http } from '@/shared/api/http';
import { useToastStore } from '@/shared/store/toast-store';
import { mixedOrderFixture, pageOf, refundedOrderFixture } from '@tests/features/orders/__fixtures__/orders';
import { renderWithProviders } from '@tests/utils/render';

const money = (text: string) => text.replace(/\s/g, ' ');

const setup = async () => {
  const user = userEvent.setup();
  const get = vi.spyOn(http, 'get').mockResolvedValue({ data: pageOf([mixedOrderFixture, refundedOrderFixture]) });
  const post = vi.spyOn(http, 'post').mockResolvedValue({ data: { data: { refund: {}, order: mixedOrderFixture } } });
  renderWithProviders(<OrderListPage />, { route: '/orders' });
  await user.click(await screen.findByRole('button', { name: 'Refund ORD-10482' }));
  const dialog = screen.getByRole('dialog', { name: 'Refund ORD-10482' });
  return { user, get, post, dialog };
};

const total = () => money(screen.getByTestId('refund-total').textContent ?? '');
const checkbox = (name: string) => screen.getByRole('checkbox', { name });

async function fillReview(user: ReturnType<typeof userEvent.setup>, reason = 'Quality Issue', channel = 'Original Payment Method') {
  await user.selectOptions(screen.getByLabelText('Reason'), reason);
  await user.selectOptions(screen.getByLabelText('Channel'), channel);
}

describe('RefundDialog', () => {
  beforeEach(() => {
    useRefundStore.getState().close();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides Refund for an order with nothing left to refund', async () => {
    vi.spyOn(http, 'get').mockResolvedValue({ data: pageOf([refundedOrderFixture]) });
    renderWithProviders(<OrderListPage />, { route: '/orders' });

    await screen.findByRole('button', { name: /^ORD-10484/ });
    expect(screen.queryByRole('button', { name: 'Refund ORD-10484' })).not.toBeInTheDocument();
  });

  it('opens on the select step with nothing selected', async () => {
    const { dialog } = await setup();

    expect(within(dialog).getByRole('listitem', { current: 'step' })).toHaveTextContent('Select Items');
    expect(total()).toBe('MYR 0.00');
    expect(within(dialog).getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('hides checkboxes for anything already refunded', async () => {
    await setup();

    expect(screen.queryByRole('checkbox', { name: 'Refund unit L1-1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Refund Extra Shot on L1-1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Refund unit L2-2' })).not.toBeInTheDocument();
    expect(checkbox('Refund unit L1-2')).toBeInTheDocument();
    expect(checkbox('Refund delivery fee')).toBeInTheDocument();
  });

  it('disables the paid add-ons left on a refunded unit, and ticks them only for a full refund', async () => {
    const { user } = await setup();

    expect(checkbox('Refund Oat Milk on L2-2')).toBeDisabled();
    expect(checkbox('Refund Brown Sugar Syrup on L2-2')).toBeDisabled();
    expect(checkbox('Refund Oat Milk on L2-2')).not.toBeChecked();

    await user.click(checkbox('Select All'));
    expect(checkbox('Refund Oat Milk on L2-2')).toBeChecked();
    expect(checkbox('Refund Brown Sugar Syrup on L2-2')).toBeChecked();

    await user.click(checkbox('Refund delivery fee'));
    expect(checkbox('Refund Oat Milk on L2-2')).not.toBeChecked();
    expect(total()).toBe('MYR 54.00');
  });

  it('lists the locked add-ons in the review of a full refund', async () => {
    const { user, dialog } = await setup();
    await user.click(checkbox('Select All'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));

    const units = within(dialog).getByRole('list', { name: 'Add-ons of L2-2' });
    expect(within(units).getByText('+ Oat Milk')).toBeInTheDocument();
    expect(within(units).getByText('+ Brown Sugar Syrup')).toBeInTheDocument();
    expect(money(screen.getByTestId('refund-amount').textContent ?? '')).toBe('MYR 61.50');
  });

  it('refunds all add-ons of a chosen unit and locks them', async () => {
    const { user } = await setup();

    await user.click(checkbox('Refund unit L1-2'));

    expect(checkbox('Refund Extra Shot on L1-2')).toBeChecked();
    expect(checkbox('Refund Extra Shot on L1-2')).toBeDisabled();
    expect(total()).toBe('MYR 15.90');
  });

  it('lets an add-on be refunded on its own', async () => {
    const { user } = await setup();

    await user.click(checkbox('Refund Oat Milk on L2-1'));

    expect(checkbox('Refund unit L2-1')).not.toBeChecked();
    expect(checkbox('Refund all of Hazelnut Americano with Oat Milk and Brown Sugar Syrup')).toHaveAttribute(
      'aria-checked',
      'mixed',
    );
    expect(total()).toBe('MYR 1.50');
  });

  it('selects a whole line with its checkbox', async () => {
    const { user } = await setup();

    await user.click(checkbox('Refund all of Butter Croissant'));

    expect(checkbox('Refund unit L3-1')).toBeChecked();
    expect(checkbox('Refund unit L3-3')).toBeChecked();
    expect(total()).toBe('MYR 23.70');
  });

  it('ticks Select All only once everything is selected', async () => {
    const { user } = await setup();

    await user.click(checkbox('Refund all of Butter Croissant'));
    expect(checkbox('Select All')).not.toBeChecked();
    expect(checkbox('Select All')).toHaveAttribute('aria-checked', 'false');

    await user.click(checkbox('Refund all of Iced Spanish Latte'));
    await user.click(checkbox('Refund all of Hazelnut Americano with Oat Milk and Brown Sugar Syrup'));
    expect(checkbox('Select All')).not.toBeChecked();

    await user.click(checkbox('Refund delivery fee'));
    expect(checkbox('Select All')).toBeChecked();
  });

  it('selects everything when Select All is clicked after a partial selection', async () => {
    const { user } = await setup();

    await user.click(checkbox('Refund unit L1-2'));
    await user.click(checkbox('Select All'));

    expect(checkbox('Select All')).toBeChecked();
    expect(total()).toBe('MYR 61.50');
  });

  it('selects everything as a full refund', async () => {
    const { user, dialog } = await setup();

    await user.click(checkbox('Select All'));

    expect(total()).toBe('MYR 61.50');
    expect(within(dialog).getByText('Full refund')).toBeInTheDocument();

    await user.click(checkbox('Refund delivery fee'));
    expect(checkbox('Select All')).not.toBeChecked();
    expect(within(dialog).queryByText('Full refund')).not.toBeInTheDocument();
  });

  it('reviews a partial refund and submits it after confirming', async () => {
    const { user, dialog, post, get } = await setup();
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(checkbox('Refund Oat Milk on L2-1'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));

    expect(within(dialog).getByRole('listitem', { current: 'step' })).toHaveTextContent('Review');
    const summary = within(dialog).getByRole('list', { name: 'Items to refund' });
    expect(within(summary).getByText('L1-2')).toBeInTheDocument();
    expect(within(summary).getByText('+ Oat Milk')).toBeInTheDocument();
    expect(within(summary).queryByText('Butter Croissant')).not.toBeInTheDocument();
    expect(within(summary).queryByText('Delivery fee')).not.toBeInTheDocument();
    expect(money(screen.getByTestId('refund-amount').textContent ?? '')).toBe('MYR 17.40');
    expect(within(dialog).getByText('Partial refund')).toBeInTheDocument();

    await fillReview(user, 'Wrong Item', 'In-App Credit');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    const confirm = await screen.findByRole('alertdialog', { name: 'Confirm refund' });
    expect(money(confirm.textContent ?? '')).toContain('You are about to refund MYR 17.40 for order ORD-10482.');
    expect(confirm).not.toHaveTextContent(/This is a (full|partial) refund/);
    const reason = within(confirm).getByText('Reason:', { exact: false });
    const channel = within(confirm).getByText('Channel:', { exact: false });
    expect(reason).toHaveTextContent(/^Reason: Wrong Item$/);
    expect(channel).toHaveTextContent(/^Channel: In-App Credit$/);
    expect(reason.compareDocumentPosition(channel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(confirm).not.toHaveTextContent("can't be undone");

    const callsBefore = get.mock.calls.length;
    await user.click(within(confirm).getByRole('button', { name: 'Confirm refund' }));

    expect(post).toHaveBeenCalledWith('/refunds', {
      orderId: 'ORD-10482',
      reason: 'wrong_item',
      channel: 'in_app_credit',
      unitIds: ['L1-2'],
      addons: [{ unitId: 'L2-1', addonId: 'A2' }],
      deliveryFee: false,
    });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(get.mock.calls.length).toBeGreaterThan(callsBefore);

    expect(await screen.findByText('Refund successful')).toBeInTheDocument();
    expect(money(screen.getByText(/refunded to In-App Credit/).textContent ?? '')).toBe(
      'MYR 17.40 refunded to In-App Credit for order ORD-10482.',
    );
  });

  it('sends only the order id for a full refund', async () => {
    const { user, dialog, post } = await setup();
    await user.click(checkbox('Select All'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(within(dialog).getByText('Full refund')).toBeInTheDocument();

    await fillReview(user);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    await user.click(await screen.findByRole('button', { name: 'Confirm refund' }));

    expect(post).toHaveBeenCalledWith('/refunds', {
      orderId: 'ORD-10482',
      reason: 'quality_issue',
      channel: 'original_payment_method',
    });
  });

  it('requires a reason and a channel before confirming', async () => {
    const { user, dialog } = await setup();
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));

    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    expect(await within(dialog).findByText('Choose a reason')).toBeInTheDocument();
    expect(within(dialog).getByText('Choose a refund channel')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('asks for remarks (up to 50 characters) when the reason is Other', async () => {
    const { user, dialog, post } = await setup();
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));

    expect(within(dialog).queryByLabelText('Remarks')).not.toBeInTheDocument();
    await fillReview(user, 'Other');
    const remarks = within(dialog).getByLabelText('Remarks');
    expect(remarks).toHaveAttribute('maxLength', '50');

    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(await within(dialog).findByText('Add remarks when the reason is Other')).toBeInTheDocument();

    await user.type(remarks, 'Cup arrived cracked');
    expect(within(dialog).getByText('19/50')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    await user.click(await screen.findByRole('button', { name: 'Confirm refund' }));

    expect(post).toHaveBeenCalledWith('/refunds', expect.objectContaining({ reason: 'other', remarks: 'Cup arrived cracked' }));
  });

  it('closes only the confirmation on Cancel', async () => {
    const { user, dialog, post } = await setup();
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    await fillReview(user);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Refund ORD-10482' })).toBeInTheDocument();
    expect(screen.getByLabelText('Reason')).toHaveValue('quality_issue');
    expect(post).not.toHaveBeenCalled();
  });

  it('keeps the selection and the form when going back', async () => {
    const { user, dialog } = await setup();
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    await fillReview(user, 'Late Delivery');

    await user.click(within(dialog).getByRole('button', { name: 'Back' }));
    expect(checkbox('Refund unit L1-2')).toBeChecked();
    await user.click(checkbox('Refund delivery fee'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));

    expect(screen.getByLabelText('Reason')).toHaveValue('late_delivery');
    expect(money(screen.getByTestId('refund-amount').textContent ?? '')).toBe('MYR 20.90');
  });

  it('shows the API error and keeps the confirmation open', async () => {
    const { user, dialog, post } = await setup();
    post.mockRejectedValue(
      new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 409,
        data: { error: 'Unit L1-2 is already refunded' },
      } as AxiosResponse),
    );
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    await fillReview(user);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    await user.click(await screen.findByRole('button', { name: 'Confirm refund' }));

    const confirm = screen.getByRole('alertdialog');
    expect(await within(confirm).findByRole('alert')).toHaveTextContent('Unit L1-2 is already refunded');
    expect(screen.queryByText('Refund successful')).not.toBeInTheDocument();
    // Radix hides the refund dialog from accessibility queries (and its name) while the confirmation is on top.
    expect(screen.getByRole('dialog', { hidden: true })).toHaveTextContent('Refund ORD-10482');
  });

  it('loads the reasons and channels from the API and shows an error if that fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/orders') return { data: pageOf([mixedOrderFixture]) };
      if (url === '/refunds/channels') return { data: { data: [{ value: 'in_app_credit', label: 'In-App Credit' }] } };
      throw new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
        status: 500,
        data: { error: 'Reasons are unavailable' },
      } as AxiosResponse);
    });
    renderWithProviders(<OrderListPage />, { route: '/orders', seedOptions: false });
    await user.click(await screen.findByRole('button', { name: 'Refund ORD-10482' }));
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('option', { name: 'In-App Credit' })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the reasons: Reasons are unavailable');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('starts fresh after being closed', async () => {
    const { user, dialog } = await setup();
    await user.click(checkbox('Refund unit L1-2'));
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Refund ORD-10482' }));
    expect(checkbox('Refund unit L1-2')).not.toBeChecked();
    expect(total()).toBe('MYR 0.00');
  });
});
