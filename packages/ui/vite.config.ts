import { readFileSync } from 'node:fs';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

// The app installs React and the other dependencies, so they stay out of the bundle.
const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)];

// The tokens are plain CSS for the app to load, so they go into dist as they are.
const tokens: Plugin = {
  name: 'copy-tokens',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'tokens.css',
      source: readFileSync(new URL('src/theme/tokens.css', import.meta.url), 'utf8'),
    });
  },
};

// Builds the package for apps outside this repo. The demo uses the source directly.
export default defineConfig({
  plugins: [
    tokens,
    react(),
    // The components rely on React Compiler for memoization, so the build runs it too, and
    // fails if it can't compile one.
    babel({ presets: [reactCompilerPreset({ panicThreshold: 'all_errors' })] }),
  ],
  build: {
    lib: {
      // The date picker has its own entry, so an app can load it later.
      entry: {
        index: 'src/index.ts',
        'date-time-picker': 'src/date-time-picker/date-time-picker.tsx',
      },
      formats: ['es'],
      cssFileName: 'style',
    },
    rolldownOptions: {
      external: (id) => external.some((name) => id === name || id.startsWith(`${name}/`)),
    },
    target: 'es2023',
  },
});
