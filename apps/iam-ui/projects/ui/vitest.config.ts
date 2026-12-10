import { angularTestConfig } from '../../../../vitest.shared.ts';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(angularTestConfig, {
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      exclude: [
        '**/*.html',
        '**/test-setup.ts',
        '**/*.spec.ts',
        '**/index.ts',
        '**/*.d.ts',
        'projects/lib/**',
      ],
      thresholds: {
        branches: 70,
        lines: 75,
      },
    },
  },
});
