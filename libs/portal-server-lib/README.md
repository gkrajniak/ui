# Portal Server Library (@platform-mesh/portal-server-lib)

@platform-mesh/portal-server-lib provides the Platform Mesh implementations that a backend built with @openmfp/portal-server-lib needs, so you can set up the portal backend for Platform Mesh.

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/platform-mesh/ui/badge)](https://scorecard.dev/viewer/?uri=github.com/platform-mesh/ui)
![Build Status](https://github.com/platform-mesh/ui/actions/workflows/ci.yml/badge.svg)
[![npm](https://img.shields.io/npm/v/@platform-mesh/portal-server-lib)](https://www.npmjs.com/package/@platform-mesh/portal-server-lib)

## Install, build and test @platform-mesh/portal-server-lib

To install, build and test @platform-mesh/portal-server-lib in the pnpm workspace of the platform-mesh/ui repository, follow these steps:

1. Check the requirements: Node.js and pnpm. The pnpm version is set in the [workspace package.json](../../package.json).
2. Run `pnpm install`.
3. Run `pnpm --filter @platform-mesh/portal-server-lib build`.
4. Run `pnpm --filter @platform-mesh/portal-server-lib test`.

The following sections describe each step in detail.

### Step 1 of installing, building and testing @platform-mesh/portal-server-lib: check the requirements Node.js and pnpm

@platform-mesh/portal-server-lib is built in the pnpm workspace of the platform-mesh/ui repository and needs Node.js and pnpm.
See the library's [package.json](package.json) for its dependencies and the [workspace package.json](../../package.json) for the pnpm version.

### Step 2 of installing, building and testing @platform-mesh/portal-server-lib: install the dependencies with pnpm

To install the dependencies of @platform-mesh/portal-server-lib in the pnpm workspace of the platform-mesh/ui repository, run the following command:

```bash
$ pnpm install
```

### Step 3 of installing, building and testing @platform-mesh/portal-server-lib: build the library with pnpm

After installing the dependencies with `pnpm install`, build @platform-mesh/portal-server-lib with:

```bash
$ pnpm --filter @platform-mesh/portal-server-lib build
```

### Step 4 of installing, building and testing @platform-mesh/portal-server-lib: run the Vitest unit tests

To execute the unit tests of @platform-mesh/portal-server-lib via Vitest, run `pnpm --filter @platform-mesh/portal-server-lib test`.

## Contributing to @platform-mesh/portal-server-lib and Platform Mesh

For instructions on how to contribute to platform-mesh, including @platform-mesh/portal-server-lib, see the [CONTRIBUTING.md](../../CONTRIBUTING.md) file of the platform-mesh/ui repository.

## Code of Conduct for contributing to Platform Mesh

For information on the expected conduct for contributing to Platform Mesh, including @platform-mesh/portal-server-lib, see our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md).

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
