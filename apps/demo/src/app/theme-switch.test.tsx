import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../common/i18n';
import { ThemeSwitch } from './theme-switch';

describe('ThemeSwitch', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, 'startViewTransition');
    localStorage.clear();
    delete document.documentElement.dataset.colorScheme;
    await i18next.changeLanguage('en');
  });

  it('switches to dark and back, and remembers the choice', async () => {
    render(<ThemeSwitch />);

    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement.dataset.colorScheme).toBe('dark');
    expect(localStorage.getItem('dc-color-scheme')).toBe('dark');

    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));

    expect(document.documentElement.dataset.colorScheme).toBe('light');
  });

  it('cross-fades where the browser can, and switches at once when motion is off', async () => {
    const startViewTransition = vi.fn((update: () => void) => {
      update();
    });

    Object.assign(document, { startViewTransition });
    const reduceMotion = (matches: boolean) =>
      vi.spyOn(globalThis, 'matchMedia').mockReturnValue({ matches } as unknown as MediaQueryList);

    render(<ThemeSwitch />);

    reduceMotion(false);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(startViewTransition).toHaveBeenCalledOnce();

    reduceMotion(true);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(document.documentElement.dataset.colorScheme).toBe('light');
  });

  it('starts from the saved choice', () => {
    localStorage.setItem('dc-color-scheme', 'dark');
    render(<ThemeSwitch />);

    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('is translated', async () => {
    await i18next.changeLanguage('sr-Latn');
    render(<ThemeSwitch />);

    expect(screen.getByRole('button', { name: 'Prebaci na tamnu temu' })).toBeInTheDocument();
  });
});
