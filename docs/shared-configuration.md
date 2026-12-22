# Shared configuration for all packages in the repository

The repository root holds the configuration that every package starts from. A package extends this shared configuration and adds only what is specific to the package.

## Prettier formatting: shared configuration from the repository root

`package.json` in the repository root sets [`@openmfp/config-prettier`](https://www.npmjs.com/package/@openmfp/config-prettier) as the Prettier configuration for the whole repository. A package needs no Prettier configuration of its own.

- Run `pnpm format` to format all files.
- Run `pnpm format:check` to check the formatting of all files.

## ESLint configuration for TypeScript and Angular packages

`eslint.config.js` in the repository root is based on [`@openmfp/eslint-config-typescript`](https://www.npmjs.com/package/@openmfp/eslint-config-typescript). It uses type-aware linting through the TypeScript project service.

- A TypeScript package without an `eslint.config.js` of its own uses the root ESLint configuration as it is.
- An Angular package adds its own `eslint.config.js` that uses the Angular rules from the root configuration:

  ```js
  export { angularConfig as default } from '../../eslint.config.js';
  ```

  Or, if the Angular package adds rules of its own:

  ```js
  import { angularConfig } from '../../eslint.config.js';
  import { defineConfig } from 'eslint/config';

  export default defineConfig(angularConfig, {
    rules: {},
  });
  ```

## TypeScript configuration: the tsconfig files a package extends

The repository root holds these shared TypeScript configuration files:

| File                    | For                                                                       |
| ----------------------- | ------------------------------------------------------------------------- |
| `tsconfig.base.json`    | the options all packages share                                            |
| `tsconfig.angular.json` | Angular apps and libraries, including the strict Angular compiler options |
| `tsconfig.node.json`    | NestJS and other Node.js packages                                         |

A package's `tsconfig.json` extends one of these files, for example `"extends": "../../tsconfig.angular.json"`, and sets its own `outDir`, `rootDir`, `types` and `include`.

## Vitest test configuration: nodeTestConfig and angularTestConfig in vitest.shared.ts

`vitest.shared.ts` in the repository root exports two configurations: `nodeTestConfig` and `angularTestConfig`. Only `angularTestConfig` adds the `jsdom` environment, so a package that uses `angularTestConfig` must list `jsdom` in its own `devDependencies`.

A package merges one of the two configurations into its own `vitest.config.ts`:

```ts
import { angularTestConfig } from '../../vitest.shared.ts';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(angularTestConfig, {
  test: {
    include: ['src/**/*.spec.ts'],
  },
});
```

An Angular package points the `runnerConfig` option of its `@angular/build:unit-test` target at its `vitest.config.ts` file.

## CI: which packages a pull request checks (affected-packages.sh) and which scripts run

`scripts/affected-packages.sh` decides which packages CI checks for a pull request: the packages the pull request changes and the packages that depend on them.

- A change outside `apps/` and `libs/` checks all packages, except for a change to Markdown files only.
- When `pnpm-lock.yaml` is the only file outside `apps/` and `libs/` that changes, and the change is only in the `importers` entries of packages in `apps/` and `libs/`, CI checks those packages and the packages that depend on them, too.
- A change to any other part of `pnpm-lock.yaml` checks all packages.

For each affected package, CI builds the package's dependencies, then checks its formatting and runs the `lint`, `test` and `build` scripts of the package, if it has them.
