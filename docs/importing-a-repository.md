# Importing a repository into this workspace

You can import a repository into this workspace with its full history and its release tags. Each repository is imported in one pull request. After the import, `git log` and `git blame` in the repository's folder show the history from the old repository.

## Repositories to import and their scripts/import-repository.sh commands

To import a repository into this workspace, run its `scripts/import-repository.sh` command from this table. The general form is `scripts/import-repository.sh <folder> platform-mesh/<repository>`. The first argument is the target folder in the workspace. The second argument is the old repository on GitHub.

| Repository                    | Command                                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| `portal`                      | `scripts/import-repository.sh apps/portal platform-mesh/portal`                                   |
| `iam-ui`                      | `scripts/import-repository.sh apps/iam-ui platform-mesh/iam-ui`                                   |
| `marketplace-ui`              | `scripts/import-repository.sh apps/marketplace-ui platform-mesh/marketplace-ui`                   |
| `contrib-generic-resource-ui` | `scripts/import-repository.sh apps/generic-resource-ui platform-mesh/contrib-generic-resource-ui` |
| `portal-ui-lib`               | `scripts/import-repository.sh libs/portal-ui-lib platform-mesh/portal-ui-lib`                     |
| `portal-server-lib`           | `scripts/import-repository.sh libs/portal-server-lib platform-mesh/portal-server-lib`             |

## Import a repository into the workspace with scripts/import-repository.sh

To import a repository into this workspace with its history and release tags, follow these steps:

1. Meet the prerequisites: install git filter-repo and set up commit signing.
1. Create a branch from an up-to-date `main` with a clean working tree.
1. Run `scripts/import-repository.sh <folder> platform-mesh/<repository>` for the repository. The commands are in the table above.
1. Check the staged merge and commit it with `git commit --signoff`.
1. If the import has more than 250 commits, split it into several pull requests for the DCO check.
1. Push the branch without the tags. Open a pull request titled `chore(<name>): import the history of platform-mesh/<name>`.
1. Merge the pull request with **Create a merge commit**.
1. After the merge, a member of the `release-managers` team pushes the tags with `git push origin 'refs/tags/<name>/*'`.

Each step is described in detail in the sections below.

### Step 1 of importing a repository: prerequisites, git filter-repo and signed commits

Before you run `scripts/import-repository.sh` to import a repository into this workspace, do the following:

- Install [git filter-repo](https://github.com/newren/git-filter-repo/blob/main/INSTALL.md).
- [Set up commit signing](https://docs.github.com/en/authentication/managing-commit-signature-verification). The key must be added to your GitHub account as a signing key. Set `git config user.email` to an email address of your GitHub account. This is required because the `all branches - signed commits` ruleset only accepts commits whose signature GitHub verifies.
- If your key is protected by a passphrase, load it into your agent first, for example with `ssh-add`. Otherwise you are asked for the passphrase once for every commit.

### Step 2 of importing a repository: create a branch from main

Before you run `scripts/import-repository.sh`, create a branch from an up-to-date `main`. Your working tree must be clean. The import script stages its merge into this branch.

### Step 3 of importing a repository: run scripts/import-repository.sh

Run the import command for the repository, for example `scripts/import-repository.sh apps/iam-ui platform-mesh/iam-ui`. The commands for all repositories are in the table [Repositories to import and their scripts/import-repository.sh commands](#repositories-to-import-and-their-scriptsimport-repositorysh-commands).

The script rewrites the history and stages a merge into your branch. For details, see [How scripts/import-repository.sh rewrites history, tags, sign-offs and signatures](#how-scriptsimport-repositorysh-rewrites-history-tags-sign-offs-and-signatures).

When the script finishes, it lists the tags it left out and the reason for each. The following tags are left out:

- tags of a version that another tag of the same version replaced
- tags that are not on `main`
- tags that are not version tags

### Step 4 of importing a repository: check and commit the staged merge with --signoff

After `scripts/import-repository.sh` has staged the merge of the imported history into your branch, check the staged merge. Then commit it with `git commit --signoff`.

The merge commit must contain only the import. Put the changes that make the package work in the workspace into later commits on the same branch. Examples of such changes are replacing `package-lock.json` with the workspace lockfile and removing the files that the workspace provides.

### Step 5 of importing a repository: split imports over 250 commits for the DCO check

The DCO check reads at most 250 commits of a pull request. If the imported history has more than 250 commits, split the import into several pull requests of at most 250 commits each, and merge these pull requests one after the other:

1. Each pull request merges a later commit of the imported history than the pull request before it, so that each pull request contains at most 250 commits.
1. The last pull request merges the head of the imported `main` branch.

Until the last pull request is merged, leave the package out of the workspace. To do this, add `'!<folder>'` to `pnpm-workspace.yaml`. This keeps `pnpm install --frozen-lockfile` working.

### Step 6 of importing a repository: push the branch and open the pull request

Push the import branch without the tags. Then open a pull request titled `chore(<name>): import the history of platform-mesh/<name>`, for example `chore(iam-ui): import the history of platform-mesh/iam-ui`.

Do not push the tags yet. They are pushed after the merge, so that they point at commits on `main`.

### Step 7 of importing a repository: merge with Create a merge commit

Merge the import pull request with **Create a merge commit**. Do not squash the pull request, because a squash merge would throw the imported history away.

### Step 8 of importing a repository: who can push the imported <name>/v* release tags (release-managers team)

When you import a repository with `scripts/import-repository.sh`, the script creates `<name>/v<version>` tags, for example `iam-ui/v0.12.38`. Only a member of the `release-managers` team can push these tags. The reason is the `component release tags` ruleset, which lets only the `release-managers` team create `*/v*` tags.

Push the tags after the import pull request is merged, so that they point at commits on `main`. Ask a member of the `release-managers` team to run:

```sh
git push origin 'refs/tags/<name>/*'
```

## How scripts/import-repository.sh rewrites history, tags, sign-offs and signatures

When you import a repository into this workspace, `scripts/import-repository.sh <folder> platform-mesh/<repository>` does the following:

1. It clones the repository from GitHub into a temporary folder. Your checkouts of the old repository are not touched.
1. It keeps only `main` and the tags on `main`.
1. It turns the release tags into one tag per version. Each tag is named `<name>/v<version>` after the folder name, for example `iam-ui/v0.12.38`. Most versions have both an `X.Y.Z` tag and a `vX.Y.Z` tag. If the two tags point at different commits, the `vX.Y.Z` tag wins, because the GitHub Releases are attached to it.
1. It moves every file of every commit into the target folder with `git filter-repo`. It writes the rewritten history with SHA-256 object IDs, like this repository uses. This is necessary because git cannot fetch between a SHA-1 repository and a SHA-256 repository.
1. It rewrites pull request references in commit messages. For example, `(#123)` becomes `(platform-mesh/iam-ui#123)`. This way the references keep pointing at the pull requests in the old repository.
1. It adds a sign-off to every commit that has no `Signed-off-by`, so that the DCO check passes:
   - A sign-off uses exactly the name and email of the commit's author. The DCO check compares both, so a sign-off with a different spelling of the name does not count.
   - Commits of bots, such as Renovate, are left as they are, because the DCO check skips them.
   - Your own commits, which use the email of your `git config user.email`, get your sign-off.
   - Every other commit gets you as author and committer. The original author is kept in a `Co-authored-by` trailer, and the commit gets your sign-off. With this sign-off you certify the commit under clause (b) of the [Developer Certificate of Origin](https://developercertificate.org/), as work under an open source license.
   - The files and dates of every commit stay the same.
1. It signs every commit with your key, with you as the committer, so that the `all branches - signed commits` ruleset accepts the commits. `git filter-repo` cannot keep the original signatures. The authors and dates stay the same.
1. It fetches the rewritten history and the tags, and stages a merge of the history into your branch.

At the end, the script lists the tags it left out and the reason for each: tags of a version that another tag of the same version replaced, tags that are not on `main`, and tags that are not version tags.

## What stays in the old repository after importing it into this workspace

When you import a repository with `scripts/import-repository.sh`, the following stay in the old repository: the GitHub Releases, the issues, the pull requests and the old tags.
