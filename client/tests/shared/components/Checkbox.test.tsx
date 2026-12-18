import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from '@/shared/components/Checkbox';

describe('Checkbox', () => {
  it.each([
    [true, 'true'],
    [false, 'false'],
    ['indeterminate', 'mixed'],
  ] as const)('reports checked=%s as aria-checked=%s', (checked, aria) => {
    render(<Checkbox checked={checked} aria-label="Pick" />);

    expect(screen.getByRole('checkbox', { name: 'Pick' })).toHaveAttribute('aria-checked', aria);
  });

  it('selects everything when an indeterminate box is clicked', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox checked="indeterminate" onCheckedChange={onCheckedChange} aria-label="Pick" />);

    await userEvent.click(screen.getByRole('checkbox'));

    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('unchecks a checked box', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox checked onCheckedChange={onCheckedChange} aria-label="Pick" />);

    await userEvent.click(screen.getByRole('checkbox'));

    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it('ignores clicks when disabled', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox checked onCheckedChange={onCheckedChange} disabled aria-label="Pick" />);

    await userEvent.click(screen.getByRole('checkbox'));

    expect(screen.getByRole('checkbox')).toBeDisabled();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
