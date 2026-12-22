# Platform Mesh UI

`platform-mesh/ui` is the workspace repository for the Platform Mesh UI code: the portal, its libraries and the micro-frontends. They share one toolchain, one dependency set, one CI and one release pipeline. A change that touches the portal, its libraries and a micro-frontend therefore lands in one pull request.

## Archived repositories that moved into platform-mesh/ui

The packages of `platform-mesh/ui` moved here from their own repositories, which are now archived. The move was planned in [epic: UI monorepo platform-mesh/ui](https://github.com/platform-mesh/ui/issues/45) and [RFC 013: Repository Consolidation](https://github.com/platform-mesh/architecture/blob/main/rfc/013-repo-consolidation.md):

| Archived repository                                                                                            | Folder                     | Kind           |
| -------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------- |
| [`portal`](https://github.com/platform-mesh/portal) (frontend and backend)                                     | `apps/portal`              | app            |
| [`iam-ui`](https://github.com/platform-mesh/iam-ui)                                                            | `apps/iam-ui`              | micro-frontend |
| [`marketplace-ui`](https://github.com/platform-mesh/marketplace-ui)                                            | `apps/marketplace-ui`      | micro-frontend |
| [`contrib-generic-resource-ui`](https://github.com/platform-mesh/contrib-generic-resource-ui)                  | `apps/generic-resource-ui` | micro-frontend |
| [`portal-ui-lib`](https://github.com/platform-mesh/portal-ui-lib) (`@platform-mesh/portal-ui-lib`)             | `libs/portal-ui-lib`       | npm library    |
| [`portal-server-lib`](https://github.com/platform-mesh/portal-server-lib) (`@platform-mesh/portal-server-lib`) | `libs/portal-server-lib`   | npm library    |

Each repository moved into `platform-mesh/ui` with its full history, as described in [Importing a repository](docs/importing-a-repository.md).

## Install, build, lint and test platform-mesh/ui with pnpm

The `platform-mesh/ui` repository is a [pnpm workspace](https://pnpm.io/workspaces). Apps live in `apps/`, libraries live in `libs/`, and all of them share one `pnpm-lock.yaml`.

1. Install pnpm, for example with `npm install --global pnpm`. pnpm switches by itself to the version pinned in `packageManager` in `package.json`.
1. Run `pnpm install` in the repository root.
1. Run `pnpm build`, `pnpm lint` or `pnpm test` in the root to build, lint or test all packages. To run a script for one package, run `pnpm --filter <package> run <script>`.
1. Run `pnpm format` to format all files.

The shared ESLint, Prettier, TypeScript and Vitest configuration, and how CI picks the packages to check, are described in [Shared configuration](docs/shared-configuration.md).

## Run the Platform Mesh portal, libraries and micro-frontends locally with pnpm dev

`pnpm dev` runs the portal, the libraries and the micro-frontends of `platform-mesh/ui` on your machine, against a Platform Mesh that runs in kind. The portal uses the libraries from the workspace: a change in `libs/` is rebuilt and reaches the running portal, without yalc or `npm link`.

1. Clone [platform-mesh/platform-mesh](https://github.com/platform-mesh/platform-mesh) and start Platform Mesh there with `task tilt:up -- --frontend-cors`. The `--frontend-cors` flag lets the browser call the APIs of the cluster from the local portal, and lets the local portal log in. Run `task tilt:trust` once for each new cluster, so that the browser trusts its certificates.
1. Write the environment of the portal backend from the running cluster. Run this in your platform-mesh/platform-mesh checkout, with the path of your `platform-mesh/ui` repository:

   ```bash
   contrib/tilt/hack/print-frontend-env.sh > /path/to/ui/apps/portal/backend/.env
   ```

   `task tilt:help` prints the same environment.

1. Run `pnpm install` and `pnpm dev` in the root of the `platform-mesh/ui` repository.
1. Open http://portal.localhost:4300 and log in:
   - With Keycloak, the default identity provider of Tilt, sign up with **Register** on the login page.
   - With Dex (`task tilt:up -- --with=dex --frontend-cors`), log in as `admin@portal.localhost` with the password `password`.

### Packages and URLs started by pnpm dev in platform-mesh/ui

`pnpm dev` in the root of `platform-mesh/ui` builds the libraries once, then starts:

| Package                              | Runs                         | URL                                        |
| ------------------------------------ | ---------------------------- | ------------------------------------------ |
| `@platform-mesh/portal-ui-lib`       | rebuild of `dist/` on change |                                            |
| `@platform-mesh/portal-server-lib`   | rebuild of `dist/` on change |                                            |
| `@platform-mesh/portal-backend`      | backend, restarts on change  | http://localhost:3000                      |
| `@platform-mesh/portal-frontend`     | portal                       | http://portal.localhost:4300               |
| `@platform-mesh/iam-ui`              | library in watch mode, UI    | http://localhost:4200/ui/iam/ui/           |
|                                      | web components               | http://localhost:4002                      |
| `@platform-mesh/marketplace-ui`      | UI                           | http://localhost:4201/ui/marketplace/ui/   |
| `@platform-mesh/generic-resource-ui` | UI                           | http://localhost:4202/ui/generic-resource/ |

### "Could not resolve @platform-mesh/portal-ui-lib" while the library rebuilds during pnpm dev

While `@platform-mesh/portal-ui-lib` rebuilds during `pnpm dev`, the local portal reports `Could not resolve "@platform-mesh/portal-ui-lib/…"` for about a second, because the library build empties `dist/` first. The portal rebuilds and reloads the page by itself when the library build is done.

### Show the local micro-frontends in the Platform Mesh portal with Development Mode

This section applies to the local Platform Mesh portal of `platform-mesh/ui` at http://portal.localhost:4300, which `pnpm dev` starts together with the local micro-frontends.

The local portal shows the micro-frontends that are deployed in the cluster until you add the local ones:

1. In the portal, open the user menu, then **Settings**, then **Development**.
1. Switch on **Is Development Mode Active?**.
1. Add the configuration URL of each app you want to see, and save. The portal reloads and shows the local pages as extra entries in the navigation.

| App                   | Configuration URL                                                         |
| --------------------- | ------------------------------------------------------------------------- |
| iam-ui                | http://localhost:4200/ui/iam/ui/assets/content-configuration.json         |
| iam-ui web components | http://localhost:4002/assets/content-configuration-global.json            |
| marketplace-ui        | http://localhost:4201/ui/marketplace/ui/assets/content-configuration.json |

After saving, the navigation shows each local page next to the deployed one:

| App            | Local page in the navigation | Deployed page next to it |
| -------------- | ---------------------------- | ------------------------ |
| iam-ui         | **Members (local)**          | **Members**              |
| marketplace-ui | **Marketplace (local)**      | **Marketplace**          |

Pages without their own navigation entry, for example the **Add Members** and provider details dialogs, replace the deployed pages under both the local and the deployed navigation entries. The iam-ui web components replace the deployed ones in the header of the profile page.

### Run the Platform Mesh portal locally with a single local micro-frontend

This requires Platform Mesh running in kind (`task tilt:up -- --frontend-cors`) and `apps/portal/backend/.env` written, see [Run the Platform Mesh portal, libraries and micro-frontends locally with pnpm dev](#run-the-platform-mesh-portal-libraries-and-micro-frontends-locally-with-pnpm-dev).

1. Run `pnpm dev:portal` in the root of `platform-mesh/ui`. It starts only the libraries and the portal.
1. Run the app in a second terminal, for example `pnpm --filter @platform-mesh/marketplace-ui dev`.
1. In the portal, open the user menu > **Settings** > **Development**, switch on **Is Development Mode Active?**, add the configuration URL of the app (for example http://localhost:4201/ui/marketplace/ui/assets/content-configuration.json for marketplace-ui) and save.

## Release the platform-mesh/ui libraries and container images

The libraries of `platform-mesh/ui` are released as npm packages, and the portal, iam-ui and marketplace-ui are released as container images. Each package has its own version and is released with the `release` workflow in the GitHub Actions tab. See [Releasing](RELEASING.md).

| Library                            | Latest release                                                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `@platform-mesh/portal-ui-lib`     | [![npm](https://img.shields.io/npm/v/@platform-mesh/portal-ui-lib)](https://www.npmjs.com/package/@platform-mesh/portal-ui-lib)         |
| `@platform-mesh/portal-server-lib` | [![npm](https://img.shields.io/npm/v/@platform-mesh/portal-server-lib)](https://www.npmjs.com/package/@platform-mesh/portal-server-lib) |

## Support, feedback and contributing to platform-mesh/ui

The `platform-mesh/ui` project is open to feature requests, suggestions and bug reports via [GitHub issues](https://github.com/platform-mesh/ui/issues). Contribution and feedback are encouraged and always welcome. For more information about how to contribute, see our [Contribution Guidelines](CONTRIBUTING.md).

## Report a security problem in platform-mesh/ui

If you find any bug in `platform-mesh/ui` that may be a security problem, please follow the instructions in [our security policy](https://github.com/platform-mesh/ui/security/policy) on how to report it. Please do not create GitHub issues for security-related doubts or problems.

## Code of Conduct for contributing to Platform Mesh

Please refer to our [Code of Conduct](https://github.com/platform-mesh/.github/blob/main/CODE_OF_CONDUCT.md) for information on the expected conduct for contributing to Platform Mesh.

## Licensing of platform-mesh/ui

Please see our [LICENSE](LICENSE) for copyright and license information of `platform-mesh/ui`. Detailed information including third-party components and their licensing/copyright information is available via the [REUSE tool](https://api.reuse.software/info/github.com/platform-mesh/ui).

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
