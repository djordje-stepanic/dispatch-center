import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // React Compiler through Babel: the stable 1.0 compiler, not the experimental Rust port.
  // It memoizes components automatically, so we don't hand-write useMemo/useCallback.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
});
