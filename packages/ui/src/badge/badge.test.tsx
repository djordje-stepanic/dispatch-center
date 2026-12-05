import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './badge';

describe('Badge', () => {
  it('shows the text with its tone', () => {
    render(<Badge tone="danger">Fire</Badge>);

    expect(screen.getByText('Fire')).toHaveAttribute('data-tone', 'danger');
  });

  it('is neutral by default', () => {
    render(<Badge>Other</Badge>);

    expect(screen.getByText('Other')).toHaveAttribute('data-tone', 'neutral');
  });
});
