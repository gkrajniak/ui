import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@openmfp\/portal-server-lib$/,
        replacement: fileURLToPath(
          new URL('./__mocks__/@openmfp/portal-server-lib.js', import.meta.url),
        ),
      },
    ],
  },
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'cobertura', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
