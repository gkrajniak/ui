import { angularTestConfig } from '../../vitest.shared.ts';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(angularTestConfig, {
  test: {
    sequence: { shuffle: true },
    setupFiles: ['./test-stubs/local-storage.ts'],
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
      },
    },
    server: {
      deps: {
        inline: [/@openmfp\/ngx/],
      },
    },
  },
  resolve: {
    alias: [
      { find: /^gridstack(\/.+)?$/, replacement: '/test-stubs/gridstack.js' },
    ],
  },
});
