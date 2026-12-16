import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { applyBrand, findBrand, savedBrandId } from '../common/brands';
import { initI18n, savedLocale } from '../common/i18n';
import { createMockIncidentsApi, IncidentsStore } from '../features/incidents';
import { App } from './App';

const brand = findBrand('default');

function renderApp() {
  const incidents = new IncidentsStore(createMockIncidentsApi({ snapshotUrl: '/data.json' }));

  render(<App initialBrand={brand} incidents={incidents} />);
}

describe('App', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(async () => {
    await i18next.changeLanguage('en');
    applyBrand(brand);
    localStorage.clear();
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

  it('changes the language from its menu and the brand from the demo settings, and remembers them', async () => {
    const user = userEvent.setup();

    renderApp();

    await user.click(screen.getByRole('button', { name: 'Language: English' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Srpski' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Incidenti' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Jezik: Srpski' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('sr-Latn');
    expect(savedLocale()).toBe('sr-Latn');

    await user.click(screen.getByRole('button', { name: 'Demo podešavanja' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Northgate Fire & Rescue' }));

    expect(screen.getByText('Northgate Fire & Rescue', { selector: 'span' })).toBeInTheDocument();
    expect(document.title).toBe('Northgate Fire & Rescue');
    expect(document.documentElement.dataset.brand).toBe('northgate');
    expect(savedBrandId()).toBe('northgate');
  });

  it('closes a menu with Escape and puts focus back on its button', async () => {
    const user = userEvent.setup();

    renderApp();
    const button = screen.getByRole('button', { name: 'Demo settings' });

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Brand' })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu', { name: 'Brand' })).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('works the language menu with the keyboard, as a WAI-ARIA menu button', async () => {
    const user = userEvent.setup();

    renderApp();
    const button = screen.getByRole('button', { name: 'Language: English' });

    button.focus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveFocus();
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'Srpski' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitemradio', { name: 'Srpski' })).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Jezik: Srpski' })).toHaveFocus();
  });

  it('closes a menu on a click outside, or when another one opens', async () => {
    const user = userEvent.setup();

    renderApp();

    await user.click(screen.getByRole('button', { name: 'Language: English' }));
    await user.click(screen.getByRole('heading', { level: 1 }));
    expect(screen.queryByRole('menu', { name: 'Language' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Language: English' }));
    await user.click(screen.getByRole('button', { name: 'Demo settings' }));
    expect(screen.queryByRole('menu', { name: 'Language' })).not.toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Brand' })).toBeInTheDocument();
  });
});
