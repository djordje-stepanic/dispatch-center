import '@dispatch-center/ui/tokens.css';
import './app/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { applyBrand, findBrand } from './brands';
import { loadAppConfig } from './common/config/app-config';
import { initI18n, toLocale } from './common/i18n';
import { applyColorScheme, readColorScheme } from './common/theme';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

// Before anything else, so the page never flashes in the wrong theme.
applyColorScheme(readColorScheme());

const config = await loadAppConfig();
const brand = findBrand(config.brand);
applyBrand(brand);
await initI18n(toLocale(config.locale));

createRoot(rootElement).render(
  <StrictMode>
    <App brand={brand} />
  </StrictMode>,
);
