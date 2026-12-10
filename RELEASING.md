# Releasing

`platform-mesh/ui` releases two kinds of packages, both with the [`release` workflow](https://github.com/platform-mesh/ui/actions/workflows/release.yml):

| Package                                                   | Folder                   | Released as                                                                   | Picked up by                                      |
| --------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| `@platform-mesh/portal-ui-lib`                            | `libs/portal-ui-lib`     | npm package                                                                   | consumers outside this repository                 |
| `@platform-mesh/portal-server-lib`                        | `libs/portal-server-lib` | npm package                                                                   | consumers outside this repository                 |
| `portal` (`apps/portal/frontend` + `apps/portal/backend`) | `apps/portal`            | image `ghcr.io/platform-mesh/portal`, signed, with SBOMs and an OCM component | the Platform Mesh release, via the `portal` chart |
| `iam-ui`                                                  | `apps/iam-ui`            | image `ghcr.io/platform-mesh/iam-ui`, signed, with SBOMs and an OCM component | the Platform Mesh release, via the `iam-ui` chart |

A folder in `libs/` or `apps/` with a `Dockerfile` is released as an image, any other package as an npm package.

Inside the repository the portal uses both libraries from the workspace (`workspace:*`), so a portal release contains the library code of the same commit, released on npm or not.

## Versions and tags

Every package has its own SemVer version. A release is a tag `<package>/v<version>`, for example `portal-ui-lib/v0.75.1` or `portal/v0.28.1`, on `main` or on a `release-<package>-<major>.<minor>` branch for a fix to an older version line. Release candidates are `<package>/v<version>-rc.<n>`.

The versions in the `package.json` files are not maintained; the tag is the version. The workflow writes it into the npm package when it packs it, and the image tag is `v<version>`.

## Making a release

1. Open the [`release` workflow](https://github.com/platform-mesh/ui/actions/workflows/release.yml) in the Actions tab and select **Run workflow**.
1. Select the branch to release from: `main`, or a `release-<package>-<major>.<minor>` branch.
1. Choose the package and the part of the version to increase: `patch`, `minor` or `major`. Tick `prerelease` for a release candidate.
1. Leave `version` empty. The workflow takes the newest release of the package on the selected branch, the newest `<package>/v<version>` tag, increases it and creates the new tag on the latest commit of the branch. Fill in `version` only to release an exact version instead.

The workflow checks the version first: it must be higher than every release of the package on `main`, or stay in the version line of the release branch, and the tag must not exist yet. Then it pushes the tag, and the tag starts the release. The summary of the run shows the version, where it came from and the previous release.

## What the tag starts

For a library:

1. **Build:** lint, test and build the library with the libraries it depends on.
1. **Publish:** pack it with the version of the tag and publish it to npm with provenance, as `latest` for a final release from `main`, as `next` for a release candidate.
1. **GitHub release:** with release notes from the commits under the library's folder since the previous release.

For an app (`portal`, `iam-ui`):

1. **Test:** lint and test the packages in the app's folder (`apps/portal/frontend` and `apps/portal/backend`, or `apps/iam-ui`) with the libraries they use.
1. **Image:** build `apps/<app>/Dockerfile` from the repository root for `linux/amd64` and `linux/arm64`, push `ghcr.io/platform-mesh/<app>:v<version>` and sign it with cosign.
1. **SBOM, OCM and scan:** generate the CycloneDX and SPDX SBOMs, publish the signed OCM component `github.com/platform-mesh/images/<app>` at `v<version>`, and scan the SBOM with Trivy.
1. **Chart:** for a final release from `main`, start `update-chart-parameters.yaml` in `platform-mesh/platform-mesh`. It opens an auto-merging pull request that sets `appVersion: v<version>` in `charts/<app>/Chart.yaml`, so the next Platform Mesh release ships the new image.
1. **GitHub release:** with release notes from the commits under `apps/<app>` since the previous release.

A Platform Mesh release itself (`vYY.MM.P` in `platform-mesh/platform-mesh`) builds nothing from this repository: it takes the app images and OCM components at the `appVersion` of their charts. See [Releasing Platform Mesh](https://github.com/platform-mesh/platform-mesh/blob/main/docs/release/process.md).

## When a release fails

- A failed job can be re-run from the run page as long as the cause is outside the repository, for example a missing permission. A re-run uses the workflow of the tagged commit.
- A fix to the workflow or the code needs a new release: the tag of the failed one stays, so release the next version.

## Setup

The workflow relies on settings outside the repository, for every package it releases:

- **Tags:** the publisher GitHub App (ID `1415820`, key in the `PM_PUBLISHER_PRIVATE_KEY` secret) bypasses the `component release tags` and `tags - deny all` rulesets, so the workflow can push `<package>/v<version>` tags.
- **npm:** each library has a trusted publisher for `platform-mesh/ui`, workflow `release.yml`, environment `npmjs:<npm name>`.
- **GHCR:** the image and OCM packages of an app (`<app>` and `component-descriptors/github.com/platform-mesh/images/<app>`, for `portal` and `iam-ui`) give `platform-mesh/ui` write access under **Manage Actions access**.
- **Chart:** the publisher GitHub App can start workflows in `platform-mesh/platform-mesh`, and the app's chart lists `platform-mesh/ui` in `sources`.
