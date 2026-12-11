import { angularTestConfig } from '../../vitest.shared.ts';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(angularTestConfig, {
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      exclude: ['**/*.html', '**/*.spec.ts', '**/index.ts', '**/*.d.ts'],
    },
  },
});
