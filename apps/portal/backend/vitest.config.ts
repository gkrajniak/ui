import { nodeTestConfig } from '../../../vitest.shared.ts';
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(nodeTestConfig, {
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
    include: ['src/**/*.spec.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      reporter: ['text', 'cobertura', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
