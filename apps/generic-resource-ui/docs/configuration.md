# Generic Resource UI configuration

Complete guide to configuring the Generic Resource UI.

## Luigi context configuration of the Generic Resource UI

The Generic Resource UI receives its configuration through the Luigi context. The portal passes the context when it loads the microfrontend.

### ResourceDefinition structure in the Generic Resource UI Luigi context

`ResourceDefinition` is the core configuration in the Luigi context. It tells the Generic Resource UI which Kubernetes resource to display:

```typescript
interface ResourceDefinition {
  group: string; // API group (e.g., "core.platform-mesh.io", "" for core API)
  version: string; // API version (e.g., "v1alpha1", "v1")
  kind: string; // Resource kind (e.g., "Account", "ConfigMap")
  plural: string; // Plural name (e.g., "accounts", "configmaps")
  singular: string; // Singular name (e.g., "account", "configmap")
  scope: 'Cluster' | 'Namespaced'; // Resource scope
  readFromParentKcpPath?: boolean; // Query parent KCP workspace (optional)
}
```

### PortalContext structure in the Generic Resource UI Luigi context

`PortalContext` holds the connection details that the Generic Resource UI uses for the GraphQL gateway:

```typescript
interface PortalContext {
  crdGatewayApiUrl: string; // GraphQL gateway URL
  kcpWorkspaceUrl?: string; // KCP workspace URL (optional)
}
```

`kcpPath` is not a field of `PortalContext`. The KCP path for multi-workspace setups is read from the top level of the Luigi context (`context['kcpPath']`). The Generic Resource UI uses it to rebuild `crdGatewayApiUrl`.

### UiConfig structure in the Generic Resource UI Luigi context

`UiConfig` is the optional `ui` block of the Luigi context. It customizes the Generic Resource UI:

```typescript
interface UiConfig {
  title?: string; // Custom title for resource type
  showCreateButton?: boolean; // Show/hide create button (default: true)
  showDeleteButton?: boolean; // Show/hide delete button (default: true)
  showEditButton?: boolean; // Show/hide edit button (default: true)
  showYamlPanel?: boolean; // Show/hide YAML panel toggle (default: true)
  defaultPageSize?: number; // Pagination size (default: 20)
}
```

### Complete Luigi context structure (ResourceNodeContext) of the Generic Resource UI

`ResourceNodeContext` is the full context object that the portal passes to the Generic Resource UI through Luigi:

```typescript
interface ResourceNodeContext {
  token: string; // JWT bearer token for GraphQL API
  resourceDefinition: ResourceDefinition;
  portalContext: PortalContext;
  namespaceId?: string; // Current namespace (from Luigi or URL)
  accountId?: string; // Account context
  resourceId?: string; // Resource ID for detail view
  entityType?: string; // Entity type context
  entityName?: string; // Entity name context
  ui?: UiConfig; // UI customization
}
```

The optional `kcpPath` (KCP path for multi-workspace setups) is also read from this top level of the context. The Generic Resource UI uses it to rebuild `crdGatewayApiUrl`.

## Luigi context examples for the Generic Resource UI

### Luigi context example for a cluster-scoped resource (Account)

This example Luigi context makes the Generic Resource UI display a cluster-scoped resource (Account). For a cluster-scoped resource, set `scope` to `"Cluster"`.

```json
{
  "resourceDefinition": {
    "group": "core.platform-mesh.io",
    "version": "v1alpha1",
    "kind": "Account",
    "plural": "accounts",
    "singular": "account",
    "scope": "Cluster"
  },
  "portalContext": {
    "crdGatewayApiUrl": "https://portal.example.com/api/kubernetes-graphql-gateway/root:platform-mesh/graphql"
  },
  "token": "eyJhbGciOiJSUzI1NiIs..."
}
```

### Luigi context example for a namespaced core API resource (ConfigMap)

This example Luigi context makes the Generic Resource UI display a namespaced core API resource (ConfigMap). Set `group` to `""` for the core API, set `scope` to `"Namespaced"`, and set `namespaceId` to the namespace.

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
    "crdGatewayApiUrl": "https://portal.example.com/api/kubernetes-graphql-gateway/root:platform-mesh/graphql"
  },
  "namespaceId": "default",
  "token": "eyJhbGciOiJSUzI1NiIs..."
}
```

### Luigi context example for a custom resource with UI config (APIBinding)

This example Luigi context makes the Generic Resource UI display the kcp APIBinding resource. The `ui` block (see UiConfig) sets the custom title "API Bindings" and hides the create and delete buttons.

```json
{
  "resourceDefinition": {
    "group": "apis.kcp.io",
    "version": "v1alpha2",
    "kind": "APIBinding",
    "plural": "APIBindings",
    "singular": "apibinding",
    "scope": "Cluster"
  },
  "portalContext": {
    "crdGatewayApiUrl": "https://portal.example.com/api/kubernetes-graphql-gateway/root:workspaces:my-workspace/graphql"
  },
  "ui": {
    "title": "API Bindings",
    "showCreateButton": false,
    "showDeleteButton": false
  },
  "token": "eyJhbGciOiJSUzI1NiIs..."
}
```

### Luigi context example for reading from the parent KCP path (readFromParentKcpPath)

Use `readFromParentKcpPath: true` in the `resourceDefinition` for entity resources that live in a parent KCP workspace. In this example Luigi context, the Generic Resource UI reads the AccountInfo resource from the parent workspace:

```json
{
  "resourceDefinition": {
    "group": "core.platform-mesh.io",
    "version": "v1alpha1",
    "kind": "AccountInfo",
    "plural": "AccountInfoes",
    "singular": "accountinfo",
    "scope": "Cluster",
    "readFromParentKcpPath": true
  },
  "portalContext": {
    "crdGatewayApiUrl": "https://portal.example.com/api/kubernetes-graphql-gateway/root:orgs:sap:workspaces:my-workspace/graphql"
  },
  "token": "eyJhbGciOiJSUzI1NiIs..."
}
```

## ContentConfiguration example for integrating the Generic Resource UI into the portal

This example ContentConfiguration CR integrates the Generic Resource UI into the portal. It adds an "Accounts" navigation node for the Account resource, with a `create` child node and a `:resourceId` child node for the detail view. Each node passes the `resourceDefinition` in its Luigi `context`:

```yaml
apiVersion: ui.platform-mesh.io/v1alpha1
kind: ContentConfiguration
metadata:
  labels:
    ui.platform-mesh.io/entity: core_platform-mesh_io_account
  name: workspace-accounts
spec:
  inlineConfiguration:
    content: |
      {
        "name": "accounts",
        "luigiConfigFragment": {
          "data": {
            "nodes": [
              {
                "pathSegment": "accounts",
                "navigationContext": "accounts",
                "label": "Accounts",
                "icon": "employee",
                "order": 100,
                "hideSideNav": false,
                "keepSelectedForChildren": true,
                "entityType": "workspaces.workspace",
                "loadingIndicator": { "enabled": false },
                "category": {
                  "id": "administration",
                  "isGroup": true,
                  "label": "Administration",
                  "order": 100
                },
                "url": "https://{context.organization}.portal.example.com/ui/generic-resource/#/",
                "context": {
                  "resourceDefinition": {
                    "group": "core.platform-mesh.io",
                    "version": "v1alpha1",
                    "kind": "Account",
                    "plural": "accounts",
                    "singular": "account",
                    "scope": "Cluster"
                  }
                },
                "children": [
                  {
                    "pathSegment": "create",
                    "hideFromNav": true,
                    "loadingIndicator": { "enabled": false },
                    "url": "https://{context.organization}.portal.example.com/ui/generic-resource/#/create",
                    "context": {
                      "resourceDefinition": {
                        "group": "core.platform-mesh.io",
                        "version": "v1alpha1",
                        "kind": "Account",
                        "plural": "accounts",
                        "singular": "account",
                        "scope": "Cluster"
                      }
                    }
                  },
                  {
                    "pathSegment": ":resourceId",
                    "hideFromNav": true,
                    "loadingIndicator": { "enabled": false },
                    "url": "https://{context.organization}.portal.example.com/ui/generic-resource/#/:resourceId",
                    "context": {
                      "resourceDefinition": {
                        "group": "core.platform-mesh.io",
                        "version": "v1alpha1",
                        "kind": "Account",
                        "plural": "accounts",
                        "singular": "account",
                        "scope": "Cluster"
                      }
                    }
                  }
                ]
              }
            ]
          }
        }
      }
    contentType: json
```

## URL query parameters of the Generic Resource UI

The Generic Resource UI supports the following URL query parameters:

| Parameter   | Description                     | Example                  |
| ----------- | ------------------------------- | ------------------------ |
| `namespace` | Override namespace from context | `?namespace=kube-system` |

## Fallback configuration of the Generic Resource UI (assets/config.json)

If the Generic Resource UI receives no Luigi context within 500ms, it falls back to loading its configuration from `assets/config.json`. For local development without the portal, provide this file as `src/assets/config.json`.

## Set up a local development config for the Generic Resource UI

For local development without the portal, the Generic Resource UI loads `src/assets/config.json` when no Luigi context arrives within 500ms. To set up this file:

1. Pick a preset config file from the `.config/` folder, or write your own `src/assets/config.json`.
2. If you picked a preset, copy it to `src/assets/config.json`.

### Step 1 of setting up a local development config for the Generic Resource UI: pick a preset config file from .config

The Generic Resource UI includes preset fallback config files in the `.config/` folder. The `src/assets/` folder only contains `config.json` and a `configs/` folder.

| File                      | Description                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `config.kind.json`        | Kind cluster (gateway URL `https://localhost/api/kubernetes-graphql-gateway/root:platform-mesh/graphql`) |
| `config.local.json`       | Local development                                                                                        |
| `config.accountinfo.json` | AccountInfo resource                                                                                     |
| `config.configmaps.json`  | ConfigMaps                                                                                               |
| `config.deployments.json` | Deployments                                                                                              |
| `config.namespaces.json`  | Namespaces                                                                                               |
| `config.components.json`  | Custom Component resources                                                                               |

### Step 1 (alternative) of setting up a local development config for the Generic Resource UI: write your own src/assets/config.json

Instead of using a preset, you can create `src/assets/config.json` by hand. Add a resource definition, the GraphQL gateway URL and a dev token:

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
    "crdGatewayApiUrl": "https://localhost:4200/graphql"
  },
  "namespaceId": "default",
  "token": "your-dev-token"
}
```

### Step 2 of setting up a local development config for the Generic Resource UI: copy the preset to src/assets/config.json

Copy the preset config file you picked from `.config/` to `src/assets/config.json`. For example, for the Kind cluster preset:

```bash
cp .config/config.kind.json src/assets/config.json
```
