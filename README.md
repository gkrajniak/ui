# Platform Mesh UI

`platform-mesh/ui` is the workspace repository for the Platform Mesh UI code: the portal, its libraries and the micro-frontends. They share one toolchain, one dependency set, one CI and one release pipeline, so a change that touches the portal, its libraries and a micro-frontend lands in one pull request.

The repository is being set up. The packages move in one by one, as planned in [epic: UI monorepo platform-mesh/ui](https://github.com/platform-mesh/portal/issues/879) and [RFC 013: Repository Consolidation](https://github.com/platform-mesh/architecture/blob/main/rfc/013-repo-consolidation.md):

| Repository                                                                                                     | Folder                             | Kind           |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------- | -------------- |
| [`portal`](https://github.com/platform-mesh/portal) (frontend and backend)                                     | `apps/portal`                      | app            |
| [`iam-ui`](https://github.com/platform-mesh/iam-ui)                                                            | `apps/iam-ui`                      | micro-frontend |
| [`marketplace-ui`](https://github.com/platform-mesh/marketplace-ui)                                            | `apps/marketplace-ui`              | micro-frontend |
| [`contrib-generic-resource-ui`](https://github.com/platform-mesh/contrib-generic-resource-ui)                  | `apps/contrib-generic-resource-ui` | micro-frontend |
| [`portal-ui-lib`](https://github.com/platform-mesh/portal-ui-lib) (`@platform-mesh/portal-ui-lib`)             | `libs/portal-ui-lib`               | npm library    |
| [`portal-server-lib`](https://github.com/platform-mesh/portal-server-lib) (`@platform-mesh/portal-server-lib`) | `libs/portal-server-lib`           | npm library    |

Until a package has moved, its existing repository stays the place to work on it.

Each repository moves in with its full history, as described in [Importing a repository](docs/importing-a-repository.md).

## Working in the repository

The repository is a [pnpm workspace](https://pnpm.io/workspaces). Apps live in `apps/`, libraries in `libs/`, and all of them share one `pnpm-lock.yaml`.

1. Install pnpm, for example with `npm install --global pnpm`. pnpm switches to the version pinned in `packageManager` in `package.json` by itself.
1. Run `pnpm install` in the repository root.
1. Run `pnpm build`, `pnpm lint` or `pnpm test` in the root for all packages, or `pnpm --filter <package> run <script>` for one package.
1. Run `pnpm format` to format all files.

The shared ESLint, Prettier, TypeScript and Vitest configuration, and how CI picks the packages to check, are described in [Shared configuration](docs/shared-configuration.md).

## Releasing a library

| Library                            | Latest release                                                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `@platform-mesh/portal-ui-lib`     | [![npm](https://img.shields.io/npm/v/@platform-mesh/portal-ui-lib)](https://www.npmjs.com/package/@platform-mesh/portal-ui-lib)         |
| `@platform-mesh/portal-server-lib` | [![npm](https://img.shields.io/npm/v/@platform-mesh/portal-server-lib)](https://www.npmjs.com/package/@platform-mesh/portal-server-lib) |

Release a library with the [`release` workflow](https://github.com/platform-mesh/ui/actions/workflows/release.yml) in the Actions tab:

1. Select the branch to release from: `main`, or a `release-<package>-<major>.<minor>` branch for a fix to an older version line.
1. Choose the package and the part of the version to increase: `patch`, `minor` or `major`. Tick `prerelease` for a release candidate.
1. Leave `version` empty. The workflow takes the newest release of the package on the selected branch, the newest `<package>/v<version>` tag, increases it and creates the new tag on the latest commit of the branch. Fill in `version` only to release an exact version instead.

The tag starts the build, the npm publish and the GitHub release. The summary of the run shows the version, where it came from and the previous release.

## Support, Feedback, Contributing

This project is open to feature requests, suggestions and bug reports via [GitHub issues](https://github.com/platform-mesh/ui/issues). Contribution and feedback are encouraged and always welcome. For more information about how to contribute, see our [Contribution Guidelines](CONTRIBUTING.md).

## Security / Disclosure

If you find any bug that may be a security problem, please follow the instructions in [our security policy](https://github.com/platform-mesh/ui/security/policy) on how to report it. Please do not create GitHub issues for security-related doubts or problems.

## Code of Conduct

Please refer to our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md) for information on the expected conduct for contributing to Platform Mesh.

## Licensing

Please see our [LICENSE](LICENSE) for copyright and license information. Detailed information including third-party components and their licensing/copyright information is available via the [REUSE tool](https://api.reuse.software/info/github.com/platform-mesh/ui).

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
