import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Toaster } from '@/shared/components/Toaster';
import { useToastStore } from '@/shared/store/toast-store';

const show = (title: string, description?: string) => act(() => useToastStore.getState().showToast({ title, description }));

describe('Toaster', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
  });

  it('shows a toast with its title and description', () => {
    render(<Toaster />);
    show('Refund successful', 'MYR 15.90 refunded.');

    expect(screen.getByText('Refund successful')).toBeInTheDocument();
    expect(screen.getByText('MYR 15.90 refunded.')).toBeInTheDocument();
  });

  it('stacks several toasts', () => {
    render(<Toaster />);
    show('First');
    show('Second');

    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
  });

  it('removes a toast when dismissed', async () => {
    render(<Toaster />);
    show('Refund successful');

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(useToastStore.getState().toasts).toEqual([]);
    expect(screen.queryByText('Refund successful')).not.toBeInTheDocument();
  });
});
