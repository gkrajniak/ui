# iam-ui — Package-Specific Guidelines

This folder holds the **IAM UI** microfrontend for Platform Mesh, the workspace package `@platform-mesh/iam-ui`. It is an Angular multi-project workspace with three build targets:

- **`lib`** (`projects/lib/`) — shared Angular library, imported as `@platform-mesh/iam-lib`
- **`ui`** (`projects/ui/`) — standalone Angular microfrontend (iframe, served at `/ui/iam/ui/`)
- **`wc`** (`projects/wc/`) — web component bundle (ES module, served at `/ui/iam/wc/`)

`lib` must be built before `ui` or `wc` can compile. All three projects share `tsconfig.json`, which extends the workspace `tsconfig.angular.json`, and `eslint.config.js`.

## Build Commands

Run the commands from the repository root.

```bash
pnpm install                                                 # install the workspace

pnpm --filter @platform-mesh/iam-ui build:lib                # build shared library (required first)
pnpm --filter @platform-mesh/iam-ui build:lib:watch          # build library in watch mode

pnpm --filter @platform-mesh/iam-ui build:ui                 # build standalone UI
pnpm --filter @platform-mesh/iam-ui build:wc                 # build web components
pnpm --filter @platform-mesh/iam-ui build                    # build all three in order: lib → ui → wc
```

For local development, use watch mode so library changes are reflected immediately:

```bash
pnpm --filter @platform-mesh/iam-ui start:ui:watch           # builds lib in watch mode + serves UI concurrently
pnpm --filter @platform-mesh/iam-ui start:ui                 # serve UI only (lib must already be built)
pnpm --filter @platform-mesh/iam-ui start:wc                 # serve web components on port 4002
pnpm --filter @platform-mesh/iam-ui dev                      # lib in watch mode + UI on port 4200 + web components on port 4002
```

## Test Commands

```bash
pnpm --filter @platform-mesh/iam-ui test                     # run all three projects with coverage (lib → ui → wc)
```

Tests use **Vitest**. Each project has its own `vitest.config.ts`, which extends the workspace `vitest.shared.ts`. Coverage is collected via v8 and enforced at:

- **Lines: 75%**
- **Branches: 70%**

Excluded from coverage: `*.html`, `test-setup.ts`, `*.spec.ts`, `index.ts`, `*.d.ts`, and (for `ui`/`wc`) `projects/lib/**`.

Do not disable coverage thresholds. If a change causes coverage to drop below the threshold, add tests.

## Lint & Format Commands

```bash
pnpm --filter @platform-mesh/iam-ui lint                     # lint all three projects
pnpm format                                                  # format the workspace with Prettier
```

## Project Structure

```
apps/iam-ui/
├── projects/
│   ├── lib/src/lib/
│   │   ├── components/      # avatar, dashboard, status-info-popover, user-quick-view
│   │   ├── models/          # TypeScript interfaces (member, role, resource, node-context…)
│   │   ├── queries/         # GraphQL queries and mutations (iam-queries.ts)
│   │   ├── services/        # apollo/, luigi/, notification/, routing/, analytics-tracker/
│   │   ├── test/            # shared test utilities
│   │   └── utils/           # image-loadable, user-utils, response-type-helpers
│   ├── ui/src/app/
│   │   ├── app-component/
│   │   ├── app.routes.ts    # routes: /preload, /:entityId/members, /:entityId/add-members
│   │   └── micro-frontend/pages/
│   │       ├── members-page/
│   │       └── add-member-dialog/
│   └── wc/src/app/
│       ├── members-sidebar/
│       └── user-overview-header/
└── angular.json             # multi-project build config (lib, ui, wc)
```

New shared logic (services, models, components) belongs in `lib`. New pages or routes belong in `ui`. New custom elements belong in `wc`.

## Code Conventions

### Angular

- Use **standalone components** (`standalone: true`). No NgModules.
- Use **signal-based APIs**: `input()`, `output()`, `model()`, `computed()`, `effect()`.
- Use **OnPush** change detection on all components.
- Use `@platform-mesh/iam-lib` (path alias for `projects/lib/src/public-api.ts`) when importing from the library — never use relative paths that cross project boundaries.
- Angular strict template checking is enabled (`strictTemplates: true`). Fix template type errors; do not suppress them.

### TypeScript

- `strict: true` is enforced. No `any`, no non-null assertions without a documented reason.
- Additional flags in effect: `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`.
- Target and module are both **ES2022**.
- `isolatedModules: true` — every file must be a module.
- Vitest globals (`describe`, `it`, `expect`, etc.) are available without imports (`"types": ["vitest/globals"]` in tsconfig).

### GraphQL

- All queries and mutations live in `projects/lib/src/lib/queries/iam-queries.ts`.
- Use the `IamApolloClientService` (from `lib`) for all GraphQL operations — do not create ad-hoc Apollo clients.

### Formatting & Style

- Prettier config is `@openmfp/config-prettier`, set in the workspace `package.json`.
- `eslint.config.js` extends the Angular configuration of the workspace `eslint.config.js`.
- The `dist-lib/`, `dist-ui/` and `dist-wc/` directories are ignored by ESLint and Prettier.

### Web Components

- The `wc` project uses **zoneless change detection** (`provideExperimentalZonelessChangeDetection()`).
- Web components must be self-registering (`selfRegistered: true` in Luigi config).

## Hard Boundaries

- **Never import from `projects/ui` or `projects/wc` into `lib`** — the library must have no dependency on the application projects.
- **Never use relative cross-project imports** — always use the `@platform-mesh/iam-lib` alias.
- **Use `pnpm`, never `npm` or `yarn`** — dependencies are installed into the workspace lockfile; confirm with the team before changing dependency constraints.
- **Never log tokens, user IDs, emails, or other personal data** in full. Truncate to the first few characters if logging is necessary.
- **Never disable ESLint rules inline** without a comment explaining why and a TODO to remove it.
- **Never lower or skip coverage thresholds** — add tests instead.
- **Accessibility rules** (`label-has-associated-control`, `click-events-have-key-events`, `interactive-supports-focus`) are currently disabled in ESLint for HTML templates. Do not add new violations; the plan is to enable them.
