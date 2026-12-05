import { render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { defaultBrand } from '../brands/default/brand';
import { initI18n } from '../common/i18n';
import { App } from './App';

describe('App', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(async () => {
    await i18next.changeLanguage('en');
  });

  it('has one page heading and a main landmark the skip link points to', () => {
    render(<App brand={defaultBrand} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Incidents' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('shows the brand and the tagline in the current language', async () => {
    await i18next.changeLanguage('sr-Latn');
    render(<App brand={defaultBrand} />);

    expect(screen.getByText('Dispatch Center')).toBeInTheDocument();
    expect(screen.getByText('Vatrogasci i hitna pomoć · Sijetl')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Incidenti' })).toBeInTheDocument();
  });

  it('opens the data source in a new tab and says so', () => {
    render(<App brand={defaultBrand} />);
    const link = screen.getByRole('link', { name: 'Seattle Open Data (opens in a new tab)' });

    expect(link).toHaveAttribute('href', 'https://data.seattle.gov/d/kzjm-xkqj');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
