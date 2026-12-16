import '@dispatch-center/ui/tokens.css';
import './app/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { applyBrand, findBrand, savedBrandId } from './common/brands';
import { loadAppConfig } from './common/config/app-config';
import { reportError } from './common/errors';
import { initI18n, savedLocale, toLocale } from './common/i18n';
import { applyColorScheme, readColorScheme } from './common/theme';
import { createMockIncidentsApi, IncidentsStore } from './features/incidents';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

// Before anything else, so the page never flashes in the wrong theme.
applyColorScheme(readColorScheme());

// Start the data download first. It runs while config and translations load.
const incidents = new IncidentsStore(
  createMockIncidentsApi({ snapshotUrl: `${import.meta.env.BASE_URL}data/incidents.json` }),
);

void incidents.load();

const config = await loadAppConfig();
// What the user picked last time, otherwise what the deployment is configured for.
const brand = findBrand(savedBrandId() ?? config.brand);

applyBrand(brand);
await initI18n(savedLocale() ?? toLocale(config.locale));

createRoot(rootElement, {
  // Render errors, caught by the error boundary or not, go to the same place as the rest.
  onCaughtError: (error) => {
    reportError(error, 'render');
  },
  onUncaughtError: (error) => {
    reportError(error, 'render');
  },
}).render(
  <StrictMode>
    <App initialBrand={brand} incidents={incidents} />
  </StrictMode>,
);
