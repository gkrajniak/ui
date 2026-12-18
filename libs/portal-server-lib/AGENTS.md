# portal-server-lib — Package-Specific Guidelines

This package is the **`@platform-mesh/portal-server-lib`** NestJS library for Platform Mesh. It extends `@openmfp/portal-server-lib` with Platform Mesh–specific implementations and is consumed by portal backend applications.

The library is published as an ESM package (`"type": "module"`) and exposes a single entry point:

- **`@platform-mesh/portal-server-lib/portal-options`** (`src/portal-options/`) — all providers, services, and utilities

## Build Commands

```bash
pnpm --filter @platform-mesh/portal-server-lib build         # compile with NestJS CLI (nest build) → dist/
pnpm --filter @platform-mesh/portal-server-lib dev           # watch mode: rebuild dist/ on change, for the workspace
pnpm --filter @platform-mesh/portal-server-lib build:watch   # watch mode: rebuild on change and yalc publish --push --sig
```

The portal backend uses the library from the workspace: `pnpm dev` in the repository root runs `dev` here, pnpm copies every build into the backend, and the backend restarts, see Local development in the root README. `build:watch` is for consumers outside the workspace, which get the library through yalc.

## Test Commands

```bash
pnpm --filter @platform-mesh/portal-server-lib test         # run all tests with coverage
pnpm --filter @platform-mesh/portal-server-lib test:cov     # alias for test
pnpm --filter @platform-mesh/portal-server-lib test:watch   # run tests in watch mode (no coverage)
```

Tests use **Vitest** (`vitest.config.ts`). Coverage is collected with the V8 provider and enforced at:

- **Branches: 75%**
- **Functions: 89%**
- **Lines: 90%**
- **Statements: -12** (max uncovered statements)

Coverage reports are written to `test-run-reports/coverage/unit/`.

Do not disable coverage thresholds. If a change causes coverage to drop below the threshold, add tests.

## Lint & Format Commands

```bash
pnpm --filter @platform-mesh/portal-server-lib lint   # ESLint with the workspace configuration
pnpm format                                           # format the workspace with Prettier, from the repository root
```

## Project Structure

```
portal-server-lib/
├── src/
│   ├── index.ts                          # root barrel (currently empty placeholder)
│   └── portal-options/
│       ├── index.ts                      # public API barrel
│       ├── account-entity-context-provider.service.ts   # AccountEntityContextProvider
│       ├── auth-config-provider.ts                      # PMAuthConfigProvider
│       ├── logout-callback.service.ts                   # PMLogoutService
│       ├── pm-portal-context.service.ts                 # PMPortalContextService
│       ├── pm-request-context-provider.ts               # PMRequestContextProvider
│       ├── models/
│       │   ├── k8s.ts                    # K8sResourceDescriptor, K8sRequestContext, IdentityProviderConfiguration
│       │   └── luigi-context.ts          # PortalContext (extends crdGatewayApiUrl, iamServiceApiUrl)
│       ├── service-providers/
│       │   ├── content-configuration-service-providers.service.ts   # GraphQL-based ServiceProviderService
│       │   ├── kubernetes-service-providers.service.ts              # KCP virtual workspace ServiceProviderService
│       │   ├── contentconfigurations-query.ts                       # GraphQL query
│       │   └── models/
│       │       ├── contentconfigurations.ts    # ContentConfigurationQueryResponse
│       │       ├── welcome-node-config.ts      # fallback node config for root domain
│       │       └── mock-reponse.ts             # test helper
│       ├── services/
│       │   ├── kcp-k8s.service.ts        # KcpKubernetesService (KCP workspace URL resolution, k8s API clients)
│       │   └── queries.ts                # MUTATION_LOGIN GraphQL mutation
│       └── utils/
│           ├── account-hierarchy-resolver.ts   # account path / entity type manipulation
│           ├── domain.ts                        # getOrganization, getDiscoveryEndpoint
│           └── replace-string-deep.ts           # deep string replacement utility
├── vitest.config.ts
├── nest-cli.json
├── tsconfig.json
└── package.json
```

All public exports go through `src/portal-options/index.ts`. Adding a new provider or service requires exporting it there.

## Architecture Overview

The library provides concrete NestJS injectable implementations of interfaces defined in `@openmfp/portal-server-lib`:

| Class                                         | Implements               | Purpose                                                                                                                    |
| --------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `PMAuthConfigProvider`                        | `AuthConfigService`      | Reads OIDC client credentials from a KCP `IdentityProviderConfiguration` CR and resolves auth endpoints via OIDC discovery |
| `PMPortalContextService`                      | `PortalContextProvider`  | Injects `kcpWorkspaceUrl` and resolves `${org-subdomain}` / `${org-name}` placeholders in API URLs                         |
| `PMRequestContextProvider`                    | `RequestContextProvider` | Builds per-request context with `organization`, `isSubDomain`, and forwarded query params                                  |
| `AccountEntityContextProvider`                | `EntityContextProvider`  | Returns the account ID and a fixed set of Platform Mesh policies from the Luigi context                                    |
| `PMLogoutService`                             | `LogoutCallback`         | Revokes the Keycloak refresh token; falls back to id-token logout redirect                                                 |
| `ContentConfigurationServiceProvidersService` | `ServiceProviderService` | Fetches `ContentConfiguration` CRs via the CRD Gateway GraphQL API                                                         |
| `KubernetesServiceProvidersService`           | `ServiceProviderService` | Fetches `ContentConfiguration` CRs directly from KCP virtual workspaces via `@kubernetes/client-node`                      |

`KcpKubernetesService` is the central Kubernetes client. It holds three API clients (service-account credentials, OIDC user, CoreV1) and handles KCP workspace path construction (`root:orgs:<org>:<account>`).

## Key Environment Variables

| Variable                  | Used by                                                             |
| ------------------------- | ------------------------------------------------------------------- |
| `KUBECONFIG_KCP`          | `KcpKubernetesService` — path to kubeconfig for KCP                 |
| `BASE_DOMAINS_DEFAULT`    | `domain.ts`, `PMPortalContextService`, `KcpKubernetesService`       |
| `OIDC_CLIENT_ID_DEFAULT`  | `domain.ts` — fallback org name on root domain                      |
| `DISCOVERY_ENDPOINT`      | `auth-config-provider.ts` — template with `${org-name}` placeholder |
| `AUTH_SERVER_URL_DEFAULT` | `PMAuthConfigProvider` — fallback authorization endpoint            |
| `TOKEN_URL_DEFAULT`       | `PMAuthConfigProvider` — fallback token endpoint                    |
| `KCP_URL`                 | `KcpKubernetesService` — override for public KCP URL                |
| `FRONTEND_PORT`           | `KcpKubernetesService` — port appended to public KCP URL            |

## Code Conventions

### TypeScript

- `"type": "module"` — all imports must use `.js` extensions (resolved to `.ts` at build time by NodeNext).
- `module: "NodeNext"` and `moduleResolution: "NodeNext"` come from the workspace `tsconfig.node.json`, which `tsconfig.json` extends.
- `emitDecoratorMetadata: true` and `experimentalDecorators: true` — required for NestJS DI.
- `strict` is on, as TypeScript 6 sets it by default. Avoid `any`; the workspace ESLint configuration reports it.

### NestJS

- All services are `@Injectable()`. Register them in the consuming application's module.
- Use constructor injection. Do not use property injection.
- Use `@Inject(AUTH_CONFIG_INJECTION_TOKEN)` (from `@openmfp/portal-server-lib`) for injecting `AuthConfigService`.
- Use NestJS `Logger` (not `console.log`) for logging. Create a named logger per service: `new Logger(ClassName.name)`.

### KCP / Kubernetes

- All Kubernetes requests route through `KcpKubernetesService`. Do not create ad-hoc `KubeConfig` or API clients elsewhere.
- Workspace paths follow the pattern `root:orgs:<organization>:<account>` — constructed by `buildWorkspacePath`.
- `IdentityProviderConfiguration` CRs for the `welcome` organization live in `root:platform-mesh-system`; all others in `root:orgs`.
- The `core_platform-mesh_io_account` key in request context maps to the KCP account path segment.

### Privacy & Logging

- Never log tokens, client secrets, or full user identifiers. Truncate to the first few characters if logging is necessary.

### Formatting & Style

- Prettier config is `@openmfp/config-prettier`, set in the workspace `package.json`.
- ESLint config is the workspace `eslint.config.js`.

## Hard Boundaries

- **Never import from consuming application projects into this library** — the library must have no dependency on portal application code.
- **Always use `.js` extensions in import paths** — NodeNext module resolution requires them even for `.ts` source files.
- **Never log tokens, secrets, user IDs, or emails in full** — truncate if logging is necessary.
- **Never disable ESLint rules inline** without a comment explaining why and a TODO to remove it.
- **Never lower or skip coverage thresholds** — add tests instead.
- **Never create ad-hoc Kubernetes API clients** — always use `KcpKubernetesService`.
