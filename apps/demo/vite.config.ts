import babel from '@rolldown/plugin-babel';
import optimizeLocales from '@react-aria/optimize-locales-plugin';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { defineConfig, type Plugin } from 'vite';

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

// Everything comes from our own origin: no inline scripts or styles, no HTML from strings
// (Trusted Types). GitHub Pages can't send headers, so the policy goes in a <meta> tag.
// A server in front of the app would also send frame-ancestors, which a <meta> can't set.
// React Aria adds two small <style> tags of its own (touch-action for pressable elements, and
// overscroll-behavior while a popover is open on iOS). A static host can't hand out a new nonce
// per request, so the policy allows exactly these two by hash. If an update changes them,
// the end-to-end tests fail on the CSP violation.
const reactAriaStyles = [
  'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=',
  'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg=',
];
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  `style-src 'self' ${reactAriaStyles.map((hash) => `'${hash}'`).join(' ')}`,
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "require-trusted-types-for 'script'",
  "trusted-types 'none'",
].join('; ');

const csp: Plugin = {
  name: 'content-security-policy',
  // Only in the build: the dev server adds inline styles and its own scripts.
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  // Relative paths: the same build works at any address, like /dispatch-center/ on GitHub Pages.
  base: './',
  plugins: [
    csp,
    react(),
    // React Compiler through Babel: the stable 1.0 compiler, not the experimental Rust port.
    // It memoizes components automatically, so useMemo and useCallback are rarely written by
    // hand. It needs Babel 7: under Babel 8 it skipped some components without a word, so a
    // component it can't compile now fails the build.
    babel({ presets: [reactCompilerPreset({ panicThreshold: 'all_errors' })] }),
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
