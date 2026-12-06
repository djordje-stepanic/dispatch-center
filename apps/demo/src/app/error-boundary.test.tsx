import { render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../common/i18n';
import { ErrorBoundary } from './error-boundary';

function Broken(): never {
  throw new Error('Render failed');
}

describe('ErrorBoundary', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the page while nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>Incidents</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Incidents')).toBeInTheDocument();
  });

  it('shows a message and a reload button instead of a blank page', () => {
    // React logs the caught error; keep the test output clean.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Reload the page' })).toBeInTheDocument();
  });
});
