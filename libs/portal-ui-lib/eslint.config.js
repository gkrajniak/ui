import { angularConfig } from '../../eslint.config.js';
import { defineConfig } from 'eslint/config';

export default defineConfig(angularConfig, {
  ignores: ['dist-wc/', 'storybook-static/'],
});
