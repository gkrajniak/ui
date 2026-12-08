# Importing a repository

Each repository moves into this workspace with its full history and its release tags, in one pull request per repository. Afterwards `git log` and `git blame` in its folder show the history from the old repository.

| Repository                    | Command                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| `portal`                      | `scripts/import-repository.sh apps/portal platform-mesh/portal`                                           |
| `iam-ui`                      | `scripts/import-repository.sh apps/iam-ui platform-mesh/iam-ui`                                           |
| `marketplace-ui`              | `scripts/import-repository.sh apps/marketplace-ui platform-mesh/marketplace-ui`                           |
| `contrib-generic-resource-ui` | `scripts/import-repository.sh apps/contrib-generic-resource-ui platform-mesh/contrib-generic-resource-ui` |
| `portal-ui-lib`               | `scripts/import-repository.sh libs/portal-ui-lib platform-mesh/portal-ui-lib`                             |
| `portal-server-lib`           | `scripts/import-repository.sh libs/portal-server-lib platform-mesh/portal-server-lib`                     |

## Before you start

- Install [git filter-repo](https://github.com/newren/git-filter-repo/blob/main/INSTALL.md).
- Create a branch from an up-to-date `main` with a clean working tree.

## What the script does

1. Clones the repository from GitHub into a temporary folder. Your checkouts of the old repository are not touched.
1. Keeps only `main` and the tags on it.
1. Turns the release tags into one tag per version, named `<name>/v<version>` after the folder name, for example `iam-ui/v0.12.38`. Most versions have both an `X.Y.Z` and a `vX.Y.Z` tag. When both point at different commits, the `vX.Y.Z` tag wins, because the GitHub Releases are attached to it.
1. Moves every file of every commit into the target folder with `git filter-repo`. It writes the rewritten history with SHA-256 object IDs like this repository, because git cannot fetch between a SHA-1 and a SHA-256 repository.
1. Rewrites pull request references in commit messages, such as `(#123)`, to `(platform-mesh/iam-ui#123)`, so that they keep pointing at the pull requests in the old repository.
1. Fetches the rewritten history and the tags, and stages a merge of it into your branch.

At the end it lists the tags it left out and why: tags of a version that another tag of the same version replaced, tags not on `main`, and tags that are not version tags.

## Finish the import

1. Check the staged merge, then commit it with `git commit --signoff`. Keep the merge commit to the import alone: the changes that make the package work in the workspace, such as replacing `package-lock.json` with the workspace lockfile or removing the files the workspace provides, go into later commits on the same branch.
1. Push the branch, without the tags, and open a pull request titled `chore(<name>): import the history of platform-mesh/<name>`.
1. Merge the pull request with **Create a merge commit**. Squash would throw the history away.
1. Push the tags after the merge, so that they point at commits on `main`: `git push origin 'refs/tags/<name>/*'`.

## What needs an exception

- **Signed commits and DCO:** `git filter-repo` rewrites every commit, so the imported commits lose their signatures, and many of them have no `Signed-off-by`. The `all branches - signed commits` ruleset and the required DCO check therefore block the merge. The merge needs a one-time bypass of both, agreed with `@platform-mesh/tsc`, who own the rulesets in [`safe-settings/settings.yml`](https://github.com/platform-mesh/.github/blob/main/safe-settings/settings.yml).
- **Tags:** the `component release tags` ruleset lets only the `release-managers` team create `*/v*` tags, so one of them pushes the tags.

## What stays in the old repository

The GitHub Releases, issues, pull requests and the old tags stay where they are.
