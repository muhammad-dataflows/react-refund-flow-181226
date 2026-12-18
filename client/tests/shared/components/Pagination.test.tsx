import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from '@/shared/components/Pagination';

const setup = (props: Partial<Parameters<typeof Pagination>[0]> = {}) => {
  const onPageChange = vi.fn();
  const onPageSizeChange = vi.fn();
  render(
    <Pagination
      page={2}
      pageSize={2}
      total={5}
      totalPages={3}
      pageSizeOptions={[2, 5, 10]}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      {...props}
    />,
  );
  return { onPageChange, onPageSizeChange, user: userEvent.setup() };
};

describe('Pagination', () => {
  it('shows the visible range and marks the current page', () => {
    setup();

    expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 3–4 of 5');
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  });

  it('navigates with previous, next and page buttons', async () => {
    const { onPageChange, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Page 3' }));

    expect(onPageChange.mock.calls).toEqual([[1], [3], [3]]);
  });

  it('disables previous on the first page and next on the last', () => {
    setup({ page: 1, totalPages: 1, total: 2 });

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('changes the page size', async () => {
    const { onPageSizeChange, user } = setup();

    await user.selectOptions(screen.getByLabelText('Per page'), '10');

    expect(onPageSizeChange).toHaveBeenCalledWith(10);
  });

  it('shows 0–0 when empty', () => {
    setup({ page: 1, total: 0, totalPages: 0 });

    expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 0–0 of 0');
  });
});
