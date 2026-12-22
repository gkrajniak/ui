# Development Guide

Setup and development instructions for the Generic Resource UI of Platform Mesh.

## Prerequisites for developing the Generic Resource UI

- Node.js and pnpm, see the root [package.json](../../../package.json) for the pnpm version
- Local Kubernetes cluster (Kind) for testing
- mkcert for local SSL certificates

## Set up the Generic Resource UI for local development

To set up the Generic Resource UI for local development, follow these steps in order:

1. Clone the repository and install the workspace dependencies.
2. Generate local SSL certificates with mkcert in `certs/`.
3. Create `src/assets/config.json` from a config file in `.config/` and edit it.
4. Start the dev server with `pnpm start`.

Each step is described in its own section below.

### Step 1 of setting up the Generic Resource UI: clone the repository and install dependencies

Clone the Platform Mesh UI repository and install the workspace dependencies with pnpm:

```bash
# Clone the repository
git clone https://github.com/platform-mesh/ui.git
cd ui/apps/generic-resource-ui

# Install the workspace dependencies
pnpm install
```

### Step 2 of setting up the Generic Resource UI: generate local SSL certificates with mkcert

The Generic Resource UI requires HTTPS for Luigi integration. The `start` script and the serve options in `angular.json` expect the certificates at `certs/localhost+2.pem` and `certs/localhost+2-key.pem` in `apps/generic-resource-ui`. Generate the local certificates in `apps/generic-resource-ui`:

```bash
# Install mkcert if not already installed
brew install mkcert  # macOS
# or
choco install mkcert  # Windows

# Create local CA
mkcert -install

# Generate certificates
mkdir -p certs
mkcert -key-file certs/localhost+2-key.pem -cert-file certs/localhost+2.pem localhost 127.0.0.1 ::1
```

### Step 3 of setting up the Generic Resource UI: create src/assets/config.json

For local development, the Generic Resource UI reads its settings from `src/assets/config.json`. The template config files `config.kind.json` and `config.local.json` are in the `.config/` folder of `apps/generic-resource-ui`. Copy one of them to `src/assets/config.json`:

```bash
# For Kind cluster
cp .config/config.kind.json src/assets/config.json

# For local GraphQL endpoint
cp .config/config.local.json src/assets/config.json
```

Then edit `src/assets/config.json` as described in the next section.

#### Configure the Generic Resource UI for local development in src/assets/config.json

Edit `src/assets/config.json` with your settings. The file sets the resource definition to display, the GraphQL gateway URL (`portalContext.crdGatewayApiUrl`), the namespace (`namespaceId`) and the JWT (`token`):

```json
{
  "resourceDefinition": {
    "group": "",
    "version": "v1",
    "kind": "ConfigMap",
    "plural": "configmaps",
    "singular": "configmap",
    "scope": "Namespaced"
  },
  "portalContext": {
    "crdGatewayApiUrl": "https://localhost:8443/api/kubernetes-graphql-gateway/root:platform-mesh/graphql"
  },
  "namespaceId": "default",
  "token": "your-jwt-token"
}
```

Replace `your-jwt-token` with a valid JWT.

### Step 4 of setting up the Generic Resource UI: start the dev server

Start the Generic Resource UI dev server with SSL in `apps/generic-resource-ui`:

```bash
pnpm start
```

The UI opens at `https://localhost:4200/ui/generic-resource/`.

## Serve the Generic Resource UI without SSL for the local portal

`pnpm dev` in the workspace root also serves the Generic Resource UI without SSL at `http://localhost:4202/ui/generic-resource/`, see "Run the Platform Mesh portal, libraries and micro-frontends locally with pnpm dev" in the [root README](../../../README.md#run-the-platform-mesh-portal-libraries-and-micro-frontends-locally-with-pnpm-dev).

## Available pnpm scripts for the Generic Resource UI

| Command                    | Description                                        |
| -------------------------- | -------------------------------------------------- |
| `pnpm start`               | Start dev server with SSL                          |
| `pnpm dev`                 | Start dev server for the local portal, without SSL |
| `pnpm run build`           | Production build (default build configuration)     |
| `pnpm test`                | Run unit tests with coverage                       |
| `pnpm run lint`            | Run ESLint                                         |
| `pnpm exec eslint . --fix` | Fix lint issues                                    |
| `pnpm run test:e2e`        | Run Playwright tests                               |

## Project structure of the Generic Resource UI

```
generic-resource-ui/
├── src/
│   ├── app/
│   │   ├── components/        # UI components
│   │   ├── models/            # TypeScript interfaces
│   │   ├── services/          # Business logic
│   │   ├── state/             # NgRx state management
│   │   └── utils/             # Utility functions
│   ├── assets/
│   │   ├── config.json        # Local configuration file
│   │   ├── configs/           # Configuration files
│   │   └── content-configuration.json
│   └── styles.scss            # Global styles
├── .config/                   # Config templates (config.kind.json, config.local.json)
├── docs/                      # Documentation
├── e2e/                       # E2E tests
├── certs/                     # SSL certificates (local)
├── angular.json               # Angular CLI config
├── tsconfig.json              # TypeScript config
└── package.json               # Dependencies
```

## Code style for the Generic Resource UI

### TypeScript code style rules for the Generic Resource UI

- Use strict mode
- Prefer interfaces over types
- Use `readonly` for immutable properties
- Avoid `any`; use proper types

### Angular component conventions for the Generic Resource UI

- Standalone components only
- OnPush change detection
- Signals for reactive state
- New control flow syntax (`@if`, `@for`)

### Import order in Generic Resource UI source files

Follow this import order in Generic Resource UI source files:

1. Angular core
2. Angular modules
3. Third-party libraries
4. Local imports (relative paths)

## NgRx state management in the Generic Resource UI

### Add a new NgRx state feature (actions, reducer, effects, selectors) to the Generic Resource UI

In the Generic Resource UI, NgRx state management lives in `src/app/state/`. To add a new state feature, create the following files, replacing "feature" with your feature name:

1. **Actions** (`feature.actions.ts`):

```typescript
export const loadFeature = createAction('[Feature] Load');
export const loadFeatureSuccess = createAction(
  '[Feature] Load Success',
  props<{ data: FeatureData }>(),
);
```

2. **Reducer** (`feature.reducer.ts`):

```typescript
export const featureReducer = createReducer(
  initialState,
  on(loadFeature, (state) => ({ ...state, loading: true })),
  on(loadFeatureSuccess, (state, { data }) => ({
    ...state,
    data,
    loading: false,
  })),
);
```

3. **Effects** (`feature.effects.ts`):

```typescript
loadFeature$ = createEffect(() =>
  this.actions$.pipe(
    ofType(loadFeature),
    switchMap(() =>
      this.service.load().pipe(map((data) => loadFeatureSuccess({ data }))),
    ),
  ),
);
```

4. **Selectors** (`feature.selectors.ts`):

```typescript
export const selectFeatureData = createSelector(
  selectFeatureState,
  (state) => state.data,
);
```

## Testing the Generic Resource UI

### Run unit tests for the Generic Resource UI with Vitest

Run the Generic Resource UI unit tests with Vitest:

```bash
# Run once with coverage
pnpm test

# Watch mode
pnpm exec ng test
```

### Run Playwright E2E tests for the Generic Resource UI

Run the Generic Resource UI Playwright tests:

```bash
# Run all tests
pnpm run test:e2e

# Run specific test
pnpm exec playwright test e2e/visual-layout.spec.ts

# Debug mode
pnpm exec playwright test --debug

# UI mode
pnpm exec playwright test --ui
```

The spec files include `visual-layout.spec.ts`, `namespace-switching.spec.ts`, `detail-view-rendering.spec.ts` and others.

### Configure the Kind cluster for Playwright E2E tests

The Generic Resource UI E2E tests use the config from `.config/config.kind.json`. Ensure your Kind cluster is running.

## Building the Generic Resource UI

### Production build of the Generic Resource UI with pnpm run build

The default build configuration in `angular.json` is `production`, so a plain `pnpm run build` already makes a production build of the Generic Resource UI:

```bash
pnpm run build
```

Output: `dist/`

To name the production configuration explicitly:

```bash
pnpm run build --configuration=production
```

### Build the Generic Resource UI Docker image and load it into Kind

Build the Generic Resource UI Docker image and load it into the Kind cluster named `platform-mesh`. Run the commands in `apps/generic-resource-ui`, because the build context `../..` is the workspace root:

```bash
# Build Docker image
docker build -t generic-resource-ui:local --file Dockerfile ../..

# Load into Kind
kind load docker-image generic-resource-ui:local --name platform-mesh
```

### Build and validate the Generic Resource UI with Taskfile commands

If you use Taskfile (Task CLI):

```bash
# Build the image, load it into Kind and restart the deployment
task docker:kind

# Full validation
task validate
```

## Debugging the Generic Resource UI

### Debug the Generic Resource UI with Chrome DevTools source maps

1. Open Chrome DevTools
2. Go to the Sources tab
3. Find source maps under `webpack://`
4. Set breakpoints in TypeScript files

### Inspect NgRx state of the Generic Resource UI with Redux DevTools

Install the Redux DevTools browser extension to inspect the Generic Resource UI NgRx store:

- Action history
- State changes
- Time-travel debugging

### Console log prefixes in the Generic Resource UI

Key log prefixes in the Generic Resource UI browser console:

- `[ContextService]` - Context initialization
- `[SchemaEffects]` - Schema loading
- `[GenericResourceService]` - GraphQL queries
- `[DetailView]` - Detail view lifecycle

## Common issues in Generic Resource UI development

### CORS errors from the GraphQL gateway in the Generic Resource UI

Ensure the GraphQL gateway allows requests from `https://localhost:4200`, the origin of the Generic Resource UI dev server.

### SSL certificate errors in the Generic Resource UI dev server

1. Regenerate the certificates with mkcert in `apps/generic-resource-ui`:

   ```bash
   mkcert -key-file certs/localhost+2-key.pem -cert-file certs/localhost+2.pem localhost 127.0.0.1 ::1
   ```

2. Trust the local CA in your browser
3. Restart the dev server (`pnpm start`)

### Luigi context not received when running the Generic Resource UI standalone

If you run the Generic Resource UI standalone (not in the portal):

1. Check that `src/assets/config.json` exists (copy it from `.config/config.kind.json` or `.config/config.local.json`)
2. Verify that its `"token"` field holds a valid JWT
3. Look for `[ContextService]` log lines in the browser console

### GraphQL errors in the Generic Resource UI

1. Verify `portalContext.crdGatewayApiUrl` in `src/assets/config.json` (for example `https://localhost:8443/api/kubernetes-graphql-gateway/root:platform-mesh/graphql`)
2. Check that the `"token"` value in `src/assets/config.json` is a valid bearer token
3. Inspect the network tab for response details

## Contributing to the Generic Resource UI

### Branch naming for Generic Resource UI contributions

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation

### Commit message format (conventional commits) for the Generic Resource UI

Follow conventional commits:

```
feat: add new feature
fix: resolve issue with X
docs: update configuration guide
refactor: simplify component logic
```

### Pull request process for the Generic Resource UI

1. Create a feature branch
2. Make changes with tests
3. Run `pnpm run lint` and `pnpm test`
4. Create a PR with a description
5. Address review feedback

## Deploying the Generic Resource UI

### Deploy the Generic Resource UI to a local Kind cluster

Build the Generic Resource UI image, load it into your local Kind cluster and restart its deployment with the Taskfile command `task docker:kind` (requires Taskfile, the Task CLI), then check the deployment status:

```bash
# Build and deploy
task docker:kind

# Check deployment status
kubectl get pods -n platform-mesh-system -l app=generic-resource-ui
```

### Deploy the Generic Resource UI to production with the Platform Mesh Helm chart

In production, the Generic Resource UI is deployed as part of the Platform Mesh Helm chart. See the main Platform Mesh repository for deployment instructions.
