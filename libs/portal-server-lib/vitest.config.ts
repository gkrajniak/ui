import { nodeTestConfig } from '../../vitest.shared.ts';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(nodeTestConfig, {
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      enabled: true,
      reporter: ['text', 'cobertura', 'lcov'],
      reportsDirectory: 'test-run-reports/coverage/unit',
      thresholds: {
        branches: 75,
        functions: 89,
        lines: 90,
        statements: -12,
      },
    },
  },
});
