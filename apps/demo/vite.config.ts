import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { defineConfig } from 'vite';

// Safari 16.4+ covers iPhones from 2017 on. Lightning CSS rewrites newer CSS
// (like light-dark()) for these browsers, so the source can stay modern.
const targets = browserslistToTargets(browserslist('defaults, iOS >= 16.4, Safari >= 16.4'));

export default defineConfig({
  plugins: [
    react(),
    // React Compiler through Babel: the stable 1.0 compiler, not the experimental Rust port.
    // It memoizes components automatically, so we don't hand-write useMemo/useCallback.
    babel({ presets: [reactCompilerPreset()] }),
  ],
  css: {
    transformer: 'lightningcss',
    lightningcss: { targets },
  },
  build: {
    cssMinify: 'lightningcss',
  },
});
