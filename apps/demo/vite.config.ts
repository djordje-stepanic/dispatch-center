import babel from '@rolldown/plugin-babel';
import optimizeLocales from '@react-aria/optimize-locales-plugin';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { defineConfig } from 'vite';

// The browser list lives in the root package.json. CSS, JavaScript and the lint check all use it.
// Safari 16.4+ covers iPhones from 2017 on. Lightning CSS rewrites newer CSS
// (like light-dark()) for these browsers, so the source can stay modern.
const browsers = browserslist(undefined, { path: import.meta.dirname });
const targets = browserslistToTargets(browsers);
// Same browsers for JavaScript syntax: the oldest version of each, e.g. "safari16.4".
const oldest = new Map<string, number>();
for (const [name = '', version = ''] of browsers.map((browser) => browser.split(' '))) {
  const key = {
    chrome: 'chrome',
    edge: 'edge',
    firefox: 'firefox',
    safari: 'safari',
    ios_saf: 'ios',
  }[name];
  const number = Number.parseFloat(version);
  if (key && number < (oldest.get(key) ?? Infinity)) {
    oldest.set(key, number);
  }
}
const jsTargets = [...oldest].map(([name, version]) => `${name}${version}`);

export default defineConfig({
  plugins: [
    react(),
    // React Compiler through Babel: the stable 1.0 compiler, not the experimental Rust port.
    // It memoizes components automatically, so we don't hand-write useMemo/useCallback.
    babel({ presets: [reactCompilerPreset()] }),
    // React Aria ships strings for 30+ languages. Keep the app's two: English and Serbian
    // (React Aria's Serbian is Latin script).
    optimizeLocales.vite({ locales: ['en-US', 'sr-SP'] }),
  ],
  css: {
    transformer: 'lightningcss',
    lightningcss: { targets },
  },
  build: {
    target: jsTargets,
    cssMinify: 'lightningcss',
  },
});
