import { defineConfig } from 'vitest/config';

const shared = {
  environment: 'jsdom',
  setupFiles: ['./vitest.setup.ts'],
};

export default defineConfig({
  test: {
    projects: [
      {
        // The demo's own Vite config, so its tests run through the React Compiler too.
        extends: './apps/demo/vite.config.ts',
        test: { ...shared, name: 'demo', include: ['apps/demo/src/**/*.test.{ts,tsx}'] },
      },
      {
        test: {
          ...shared,
          name: 'ui',
          include: ['packages/ui/src/**/*.test.{ts,tsx}'],
          // The token test reads the real CSS file.
          css: { include: [/tokens\.css/] },
        },
      },
      {
        test: { name: 'scripts', environment: 'node', include: ['scripts/**/*.test.ts'] },
      },
    ],
  },
});
