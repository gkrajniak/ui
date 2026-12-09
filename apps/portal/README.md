> [!WARNING]
> This Repository is under development and not ready for productive use. It is in an alpha stage. That means APIs and concepts may change on short notice including breaking changes or complete removal of apis.

# Platform Mesh Portal

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/platform-mesh/ui/badge)](https://scorecard.dev/viewer/?uri=github.com/platform-mesh/ui)
![Build Status](https://github.com/platform-mesh/ui/actions/workflows/ci.yml/badge.svg)
[![REUSE status](https://api.reuse.software/badge/github.com/platform-mesh/ui)](https://api.reuse.software/info/github.com/platform-mesh/ui)

## Getting started

### Use the docker build locally

The image builds the portal from the workspace, so the build context is the repository root. From the root of `platform-mesh/ui`:

```bash
docker build --file apps/portal/Dockerfile .
```

## Requirements

The portal is part of the `platform-mesh/ui` pnpm workspace and needs Node.js and pnpm.
The `packageManager` field of the root [package.json](../../package.json) sets the pnpm version. The portal consists of two workspace packages, `@platform-mesh/portal-frontend` in [frontend](frontend) and `@platform-mesh/portal-backend` in [backend](backend), and uses `@platform-mesh/portal-ui-lib` and `@platform-mesh/portal-server-lib` from the workspace.

```bash
pnpm install
pnpm --filter "{./apps/portal/*}..." run build
```

## Contributing

Please refer to the [CONTRIBUTING.md](../../CONTRIBUTING.md) file of the workspace for instructions on how to contribute to Platform Mesh.

## Code of Conduct

Please refer to our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md) for information on the expected conduct for contributing to Platform Mesh.

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
