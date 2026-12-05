import { render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { findBrand } from '../common/brands';
import { initI18n } from '../common/i18n';
import { createMockIncidentsApi, IncidentsStore } from '../features/incidents';
import { App } from './App';

const brand = findBrand('default');

function renderApp() {
  const incidents = new IncidentsStore(createMockIncidentsApi({ snapshotUrl: '/data.json' }));
  render(<App brand={brand} incidents={incidents} />);
}

describe('App', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(async () => {
    await i18next.changeLanguage('en');
  });

  it('has one page heading and a main landmark the skip link points to', () => {
    renderApp();

    expect(screen.getByRole('heading', { level: 1, name: 'Incidents' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('shows the brand and the tagline in the current language', async () => {
    await i18next.changeLanguage('sr-Latn');
    renderApp();

    expect(screen.getByText('Dispatch Center')).toBeInTheDocument();
    expect(screen.getByText('Vatrogasci i hitna pomoć · Sijetl')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Incidenti' })).toBeInTheDocument();
  });

  it('opens the data source in a new tab and says so', () => {
    renderApp();
    const link = screen.getByRole('link', { name: 'Seattle Open Data (opens in a new tab)' });

    expect(link).toHaveAttribute('href', 'https://data.seattle.gov/d/kzjm-xkqj');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
