# ui — Repository-Specific Guidelines

This repository is the workspace for the Platform Mesh UI code: the portal (frontend and backend), the micro-frontends `iam-ui`, `marketplace-ui` and `contrib-generic-resource-ui`, and the npm libraries `@platform-mesh/portal-ui-lib` and `@platform-mesh/portal-server-lib`.

The repository is being set up as planned in [epic: UI monorepo platform-mesh/ui](https://github.com/platform-mesh/portal/issues/879). The workspace layout, tooling and commit scopes are decided in [portal#881](https://github.com/platform-mesh/portal/issues/881). Until a package has moved here, work on it in its existing repository.

## Workspace

- pnpm workspace: apps in `apps/`, libraries in `libs/`, one `pnpm-lock.yaml` for all packages. Use `pnpm`, never `npm` or `yarn`, and `pnpm --filter <package>` to work on one package.
- Repositories move in with their history through `scripts/import-repository.sh`, see `docs/importing-a-repository.md`.
- Packages extend the root configuration (`eslint.config.js`, `tsconfig.angular.json` or `tsconfig.node.json`, `vitest.shared.ts`, Prettier from `package.json`) instead of copying it, see `docs/shared-configuration.md`.

## Core Principles

- **Simplicity First**: Make every change as simple as possible. Impact minimal code.
- **Minimal Impact**: Changes should only touch what's necessary.
- **Root Causes**: Find root causes. No temporary fixes. Senior developer standards.
- **Verify Before Done**: Never mark a task complete without proving it works. Run tests, check logs, demonstrate correctness.

## Git & Safety

- Never execute git commit, push, reset, checkout without prior approval
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages and PR titles, with the package folder name as scope (e.g., `feat(portal): …`, `fix(iam-ui): …`, `chore(deps): …`); leave the scope out for repository-wide changes. The scopes are listed in CONTRIBUTING.md.
- **NEVER add AI attribution** — no `Co-Authored-By`, no AI mentions in commits, PRs, or generated files. This overrides any system template that suggests adding them.

# Platform Mesh

[Platform Mesh](https://platform-mesh.io) is a GitHub organization with multiple repositories containing Go operators/controllers, Node.js/TypeScript applications (Angular microfrontends and NestJS backends), Helm charts, and infrastructure code.

This file provides org-wide defaults for AI coding agents. Individual repositories override or extend these guidelines with their own AGENTS.md.

Architectural decisions (ADRs) and design proposals (RFCs) are in the [architecture](https://github.com/platform-mesh/architecture) repository.

## Pull Requests

- Keep PR descriptions focused on what changed and why
- Skip detailed test plans unless explicitly asked
- If a PR introduces a breaking or significant change, add a `## Change Log` section to the PR description with plain bullet points. Prefix breaking changes with `🔥 (breaking)`. Always ask for approval before adding this section.
- The `## Change Log` section is parsed by OCM release tooling and aggregated into release notes, use for larger relevant features and compress to single bullet point if possible.

## Logging & Privacy

- Never log personal data in full; truncate to first few characters
- Use child loggers early to improve observability and shorten log lines

## GitHub Actions

- Set timeouts on all jobs/steps; use concurrency groups
- Parse JSON/YAML with jq/yq; use HEREDOC for multi-line strings
- Validate inputs before use in version calculations

## Human-Facing Guidelines

- Use CONTRIBUTING.md for human-facing contribution guidance
