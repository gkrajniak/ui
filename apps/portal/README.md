> [!WARNING]
> This repository is under development and not ready for production use. It is in an alpha stage, so APIs and concepts may change on short notice, including breaking changes or complete removal of APIs.

# Platform Mesh Portal

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/platform-mesh/ui/badge)](https://scorecard.dev/viewer/?uri=github.com/platform-mesh/ui)
![Build Status](https://github.com/platform-mesh/ui/actions/workflows/ci.yml/badge.svg)
[![REUSE status](https://api.reuse.software/badge/github.com/platform-mesh/ui)](https://api.reuse.software/info/github.com/platform-mesh/ui)

## Getting started: install and build the Platform Mesh Portal

The Platform Mesh Portal is part of the `platform-mesh/ui` pnpm workspace. To install and build the portal, follow these steps:

1. Install Node.js and pnpm. The `packageManager` field of the [package.json](../../package.json) in the root of the `platform-mesh/ui` repository sets the pnpm version. For details, see [Prerequisites for the Platform Mesh Portal: Node.js and pnpm](#prerequisites-for-the-platform-mesh-portal-nodejs-and-pnpm).
2. In the root of the `platform-mesh/ui` repository, install the workspace dependencies:

   ```bash
   pnpm install
   ```

3. In the root of the `platform-mesh/ui` repository, build the portal packages and the workspace packages they depend on:

   ```bash
   pnpm --filter "{./apps/portal/*}..." run build
   ```

4. Optional: Build the Platform Mesh Portal Docker image locally. See [Step 4 of building the Platform Mesh Portal: build the Docker image locally](#step-4-of-building-the-platform-mesh-portal-build-the-docker-image-locally).

### Step 4 of building the Platform Mesh Portal: build the Docker image locally

The Platform Mesh Portal Docker image builds the portal from the `platform-mesh/ui` workspace, so the Docker build context is the repository root. Run this command from the root of the `platform-mesh/ui` repository:

```bash
docker build --file apps/portal/Dockerfile .
```

## Prerequisites for the Platform Mesh Portal: Node.js and pnpm

The Platform Mesh Portal is part of the `platform-mesh/ui` pnpm workspace and needs Node.js and pnpm. The `packageManager` field of the [package.json](../../package.json) in the root of the `platform-mesh/ui` repository sets the pnpm version.

The portal consists of two workspace packages:

| Package                          | Directory in `platform-mesh/ui`  |
| -------------------------------- | -------------------------------- |
| `@platform-mesh/portal-frontend` | [apps/portal/frontend](frontend) |
| `@platform-mesh/portal-backend`  | [apps/portal/backend](backend)   |

The portal also uses the workspace packages `@platform-mesh/portal-ui-lib` and `@platform-mesh/portal-server-lib`.

## Contributing to the Platform Mesh Portal

Please refer to the [CONTRIBUTING.md](../../CONTRIBUTING.md) file in the root of the `platform-mesh/ui` workspace for instructions on how to contribute to Platform Mesh.

## Code of Conduct for contributing to the Platform Mesh Portal

Please refer to our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md) for information on the expected conduct for contributing to Platform Mesh.

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
