import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Steps } from '@/shared/components/Steps';

describe('Steps', () => {
  it('marks the current step and completed steps', () => {
    render(<Steps steps={['Select Items', 'Review', 'Done']} current={1} />);

    const steps = screen.getAllByRole('listitem');
    expect(steps[0]).toHaveTextContent('✓Select Items');
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(steps[2]).toHaveTextContent('3Done');
  });
});
