import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';

const setup = (props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) => {
  const onOpenChange = vi.fn();
  const onConfirm = vi.fn();
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Delete item?"
      description="This can't be undone."
      onConfirm={onConfirm}
      confirmLabel="Delete"
      {...props}
    />,
  );
  return { onOpenChange, onConfirm, user: userEvent.setup() };
};

describe('ConfirmDialog', () => {
  it('shows the title and message as an alert dialog', () => {
    setup();

    const dialog = screen.getByRole('alertdialog', { name: 'Delete item?' });
    expect(dialog).toHaveAccessibleDescription("This can't be undone.");
  });

  it('calls onConfirm without closing itself', async () => {
    const { onConfirm, onOpenChange, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes on Cancel', async () => {
    const { onOpenChange, onConfirm, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('disables both buttons and blocks closing while pending', async () => {
    const { onOpenChange, user } = setup({ isPending: true, pendingLabel: 'Deleting…' });

    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows an error', () => {
    setup({ error: 'Server said no' });

    expect(screen.getByRole('alert')).toHaveTextContent('Server said no');
  });

  it('renders nothing when closed', () => {
    setup({ open: false });

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
