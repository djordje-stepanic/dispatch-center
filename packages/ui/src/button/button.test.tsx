import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('does not submit a form by default', () => {
    render(<Button>Cancel</Button>);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('type', 'button');
  });

  it('can still be a submit button', () => {
    render(<Button type="submit">Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit');
  });

  it('uses the secondary variant unless told otherwise', () => {
    render(
      <>
        <Button>Default</Button>
        <Button variant="primary">Primary</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Default' })).toHaveAttribute(
      'data-variant',
      'secondary',
    );
    expect(screen.getByRole('button', { name: 'Primary' })).toHaveAttribute(
      'data-variant',
      'primary',
    );
  });

  it('passes clicks and other props through', async () => {
    const onClick = vi.fn();

    render(
      <Button aria-label="Close" className="extra" onClick={onClick}>
        ×
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Close' });

    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(button).toHaveClass('extra');
  });

  it('does not react when disabled', async () => {
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).not.toHaveBeenCalled();
  });
});
