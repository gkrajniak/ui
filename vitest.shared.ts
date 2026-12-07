import { defineConfig, mergeConfig } from 'vitest/config';

export const nodeTestConfig = defineConfig({
  test: {
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
  },
});

export const angularTestConfig = mergeConfig(
  nodeTestConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
    },
  }),
);
