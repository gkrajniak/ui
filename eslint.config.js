import openMfpConfig from '@openmfp/eslint-config-typescript';
import openMfpAngularConfig from '@openmfp/eslint-config-typescript/angular.js';
import { defineConfig } from 'eslint/config';

const workspaceConfig = defineConfig(
  {
    ignores: ['**/dist/', '**/coverage/', '**/.angular/'],
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            '*.ts',
            'apps/*/*.ts',
            'apps/*/*/*.ts',
            'libs/*/*.ts',
          ],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
);

const vitestSpecConfig = defineConfig({
  files: ['**/*.spec.ts'],
  rules: {
    'jest/no-deprecated-functions': 'off',
    'jest/expect-expect': [
      'warn',
      { assertFunctionNames: ['expect', 'expectTypeOf'] },
    ],
  },
});

export const angularConfig = defineConfig(
  workspaceConfig,
  openMfpAngularConfig,
  vitestSpecConfig,
);

export default defineConfig(workspaceConfig, openMfpConfig, vitestSpecConfig);
