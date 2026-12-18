import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from '@/shared/components/StatusBadge';

describe('StatusBadge', () => {
  it.each([
    ['completed', 'Completed'],
    ['partial_refund', 'Partial refund'],
    ['refunded', 'Refunded'],
    ['paid', 'Paid'],
    ['cancelled', 'Cancelled'],
  ])('labels %s as "%s"', (status, label) => {
    render(<StatusBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
