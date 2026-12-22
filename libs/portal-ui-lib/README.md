# Portal UI Library

The Portal UI Library (`@platform-mesh/portal-ui-lib`) helps you set up a front end application with `@openmfp/portal-ui-lib`. It provides the required implementations for the Platform Mesh functionalities.

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/platform-mesh/ui/badge)](https://scorecard.dev/viewer/?uri=github.com/platform-mesh/ui)
![Build Status](https://github.com/platform-mesh/ui/actions/workflows/ci.yml/badge.svg)
[![npm](https://img.shields.io/npm/v/@platform-mesh/portal-ui-lib)](https://www.npmjs.com/package/@platform-mesh/portal-ui-lib)

## Getting started with developing @platform-mesh/portal-ui-lib

### Build the @platform-mesh/portal-ui-lib library with pnpm

To build the `@platform-mesh/portal-ui-lib` library, run `pnpm --filter @platform-mesh/portal-ui-lib build`. The build stores its artifacts in the `dist/` directory.

### Run the unit tests and integration tests of @platform-mesh/portal-ui-lib

To run the unit tests of the `@platform-mesh/portal-ui-lib` library with Vitest and coverage, run these commands; `test:lib` tests the `lib` project (`projects/lib`) and `test:wc` the `wc` project (`projects/wc`):

- `pnpm --filter @platform-mesh/portal-ui-lib test:lib`
- `pnpm --filter @platform-mesh/portal-ui-lib test:wc`

The command `pnpm --filter @platform-mesh/portal-ui-lib test` runs both test projects and then runs the Playwright integration tests.

## Reuse generic UI web components from @platform-mesh/portal-ui-lib without building a micro frontend

You can reuse the generic UI components of `@platform-mesh/portal-ui-lib` as web components, so you do not need to build your own micro frontend. For this task, follow the [generic UI guide](./docs/readme-generic-ui.md).

### Copy the @platform-mesh/portal-ui-lib assets into the Angular project in angular.json

When you use `@platform-mesh/portal-ui-lib`, for example to reuse its generic UI web components, configure the Angular build process in the `angular.json` file. The build must include the content of the assets from the `@platform-mesh/portal-ui-lib` library in the project assets. Add the following entry to the `assets` array of your project's build options in `angular.json` (`projects.<project-name>.architect.build.options.assets`):

```json
{
  // ... the rest of the angular.json configuration
  "assets": [
    {
      "glob": "**",
      "input": "node_modules/@platform-mesh/portal-ui-lib/assets/",
      "output": "/assets/"
    }
    // ... other configured assets
  ]
}
```

The asset entry uses these settings:

| Key      | Value                                               |
| -------- | --------------------------------------------------- |
| `glob`   | `**`                                                |
| `input`  | `node_modules/@platform-mesh/portal-ui-lib/assets/` |
| `output` | `/assets/`                                          |

For more information on reusing the generic UI web components, see the [generic UI guide](./docs/readme-generic-ui.md).

## Requirements for building @platform-mesh/portal-ui-lib: Node.js and pnpm

The `@platform-mesh/portal-ui-lib` library is built in the pnpm workspace of this repository and needs Node.js and pnpm. For the dependencies of the library, see its [package.json](package.json). For the pnpm version, see the [workspace package.json](../../package.json).

## Contributing to Platform Mesh

For instructions on how to contribute to Platform Mesh, see the [CONTRIBUTING.md](../../CONTRIBUTING.md) file of this repository.

## Code of Conduct for contributing to Platform Mesh

For information on the expected conduct for contributing to Platform Mesh, see our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md).

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
