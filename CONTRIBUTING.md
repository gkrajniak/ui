# Contributing to Platform Mesh

We want to make contributing to this project as easy and transparent as possible.

## Our development process

We use GitHub to track issues and feature requests, as well as accept pull requests.

This repository is the workspace for the Platform Mesh UI code (see [epic: UI monorepo platform-mesh/ui](https://github.com/platform-mesh/ui/issues/45)). The repositories the packages came from are archived; contribute here.

To run the portal, the libraries and the micro-frontends on your machine, follow [Run the Platform Mesh portal, libraries and micro-frontends locally with pnpm dev](README.md#run-the-platform-mesh-portal-libraries-and-micro-frontends-locally-with-pnpm-dev) in the README.

## Pull requests

You are welcome to contribute with your pull requests. These steps explain the contribution process:

1. Fork the repository and create your branch from `main`.
1. Add tests for your code.
1. If you've changed APIs, update the documentation.
1. Make sure the tests pass. The GitHub Actions checks run for your PR and will indicate any issues.
1. Sign the Developer Certificate of Origin (DCO): commit with `git commit --signoff`.
1. Give the pull request a [Conventional Commits](https://www.conventionalcommits.org/) title with the scope of the package it changes, for example `feat(portal): add a search field to the home page` or `fix(iam-ui): keep the selected account after reload`. The title becomes the squash commit message and the entry in the release notes. Use the same form for commit messages.

## Scopes

The scope of a commit or pull request title is the folder name of the package it changes:

| Scope                 | Folder                                      |
| --------------------- | ------------------------------------------- |
| `portal`              | `apps/portal`                               |
| `iam-ui`              | `apps/iam-ui`                               |
| `marketplace-ui`      | `apps/marketplace-ui`                       |
| `generic-resource-ui` | `apps/generic-resource-ui`                  |
| `portal-ui-lib`       | `libs/portal-ui-lib`                        |
| `portal-server-lib`   | `libs/portal-server-lib`                    |
| `deps`                | dependency updates, as Renovate titles them |

Leave the scope out for a change to the repository itself or to several packages at once, for example `ci: run the tests for changed packages only` or `chore: update the pnpm version`.

## Issues

We use GitHub issues to track bugs. Please ensure your description is clear and includes sufficient instructions to reproduce the issue.

## License

By contributing to Platform Mesh, you agree that your contributions will be licensed under its [Apache-2.0 license](LICENSE).
