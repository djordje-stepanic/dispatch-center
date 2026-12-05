import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['{apps,packages}/**/src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    // Tests come with the first real logic; until then an empty run is not a failure.
    passWithNoTests: true,
  },
});
