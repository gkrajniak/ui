# Shared configuration

The repository root holds the configuration that every package starts from. A package extends it and adds only what is specific to the package.

## Prettier

`package.json` in the root sets [`@openmfp/config-prettier`](https://www.npmjs.com/package/@openmfp/config-prettier) for the whole repository. A package needs no Prettier configuration of its own. Run `pnpm format` to format and `pnpm format:check` to check all files.

## ESLint

`eslint.config.js` in the root is based on [`@openmfp/eslint-config-typescript`](https://www.npmjs.com/package/@openmfp/eslint-config-typescript), with type-aware linting through the TypeScript project service.

- A TypeScript package without an `eslint.config.js` of its own uses the root configuration as it is.
- An Angular package adds an `eslint.config.js` that uses the Angular rules:

  ```js
  export { angularConfig as default } from '../../eslint.config.js';
  ```

  Or, with rules of its own:

  ```js
  import { angularConfig } from '../../eslint.config.js';
  import { defineConfig } from 'eslint/config';

  export default defineConfig(angularConfig, {
    rules: {},
  });
  ```

## TypeScript

| File                    | For                                                                       |
| ----------------------- | ------------------------------------------------------------------------- |
| `tsconfig.base.json`    | the options all packages share                                            |
| `tsconfig.angular.json` | Angular apps and libraries, including the strict Angular compiler options |
| `tsconfig.node.json`    | NestJS and other Node.js packages                                         |

A package's `tsconfig.json` extends one of them, for example `"extends": "../../tsconfig.angular.json"`, and sets its own `outDir`, `rootDir`, `types` and `include`.

## Vitest

`vitest.shared.ts` exports `nodeTestConfig` and `angularTestConfig`, which adds the `jsdom` environment; a package that uses it has `jsdom` in its own `devDependencies`. A package merges one of them into its `vitest.config.ts`:

```ts
import { angularTestConfig } from '../../vitest.shared.ts';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(angularTestConfig, {
  test: {
    include: ['src/**/*.spec.ts'],
  },
});
```

An Angular package points the `runnerConfig` option of its `@angular/build:unit-test` target at that file.

## CI

`scripts/affected-packages.sh` decides which packages a pull request checks: the packages it changes and the packages that depend on them. A change outside `apps/` and `libs/` checks all packages, except for a change to Markdown files only. When `pnpm-lock.yaml` is the only file outside `apps/` and `libs/` that changes, and the change is only in the `importers` entries of packages in `apps/` and `libs/`, CI checks those packages and the packages that depend on them, too; a change to any other part of the lockfile checks all packages. For each affected package, CI builds its dependencies, then checks its formatting and runs the `lint`, `test` and `build` scripts of the package, if it has them.
