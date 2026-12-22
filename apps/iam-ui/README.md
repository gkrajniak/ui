> [!WARNING]
> This repository is under development and not ready for production use. It is in an alpha stage, which means APIs and concepts may change on short notice, including breaking changes or the complete removal of APIs.

# Platform Mesh - iam-ui

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/platform-mesh/ui/badge)](https://scorecard.dev/viewer/?uri=github.com/platform-mesh/ui)
![Build Status](https://github.com/platform-mesh/ui/actions/workflows/ci.yml/badge.svg)
[![REUSE status](https://api.reuse.software/badge/github.com/platform-mesh/ui)](https://api.reuse.software/info/github.com/platform-mesh/ui)

## Description of the Platform Mesh iam-ui for user and role management

The Platform Mesh iam-ui provides the user interface for managing users and roles within the Platform Mesh ecosystem. It offers both a standalone UI and web components for flexible integration. The application is based on [Angular](https://github.com/angular). It uses [SAP Fundamental](https://github.com/SAP/fundamental-ngx) for UI components and [SAP Luigi](https://github.com/SAP/luigi) for micro frontend orchestration.

## Features of the Platform Mesh iam-ui

The Platform Mesh iam-ui offers these features:

- User management interface with GraphQL API integration
- Role and permission management
- Multi-tenant support
- Web components for modular integration
- Luigi micro frontend support
- SAP Fundamental design system

## Requirements for building the iam-ui: Node.js and pnpm

The Platform Mesh iam-ui is the package `@platform-mesh/iam-ui` of the `platform-mesh/ui` pnpm workspace. To build it, you need Node.js and pnpm. The `packageManager` field of the root [package.json](../../package.json) of the workspace sets the pnpm version.

## Build and run the iam-ui locally

To install, build and run the Platform Mesh iam-ui (package `@platform-mesh/iam-ui` of the `platform-mesh/ui` pnpm workspace), follow these steps:

1. Install Node.js and the pnpm version that the `packageManager` field of the root [package.json](../../package.json) sets.
2. Install the dependencies of the `platform-mesh/ui` workspace:

   ```bash
   pnpm install
   ```

3. Build the iam-ui package:

   ```bash
   pnpm --filter @platform-mesh/iam-ui build
   ```

4. Run the iam-ui: `pnpm --filter @platform-mesh/iam-ui start:ui:watch` builds the shared library in watch mode and serves the standalone UI. [AGENTS.md](AGENTS.md) lists all commands for running and building the iam-ui.

## Deploy the iam-ui to Kubernetes with Helm charts

To deploy the Platform Mesh iam-ui to Kubernetes, refer to the [helm-charts](https://github.com/platform-mesh/helm-charts) repository.

## Contributing to the Platform Mesh iam-ui

Refer to the [CONTRIBUTING.md](../../CONTRIBUTING.md) file of the `platform-mesh/ui` workspace for instructions on how to contribute to Platform Mesh and the iam-ui.

## Code of Conduct for contributing to Platform Mesh

Refer to our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md) for information on the expected conduct for contributing to Platform Mesh, including the iam-ui.

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
