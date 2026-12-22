# Integration Guide

This guide explains how to integrate the Generic Resource UI with the portal and the Kubernetes GraphQL gateway. It also describes the GraphQL operations, the Apollo Client configuration and the services that the Generic Resource UI uses.

## Integrate the Generic Resource UI with the portal and GraphQL gateway: procedure

To integrate the Generic Resource UI, a Luigi micro frontend, with the portal and the GraphQL gateway, follow these steps:

1. Register the Generic Resource UI in the portal by creating a `ContentConfiguration` CR. See [Step 1 of integrating the Generic Resource UI: register it in the portal with a ContentConfiguration CR](#step-1-of-integrating-the-generic-resource-ui-register-it-in-the-portal-with-a-contentconfiguration-cr).
2. Define the `resourceDefinition` in the context of the Luigi node. See [Step 2 of integrating the Generic Resource UI: define the resourceDefinition in the Luigi node context](#step-2-of-integrating-the-generic-resource-ui-define-the-resourcedefinition-in-the-luigi-node-context).
3. Provide the GraphQL gateway URL with the KCP workspace path. See [Step 3 of integrating the Generic Resource UI: include the KCP workspace path in the GraphQL gateway URL](#step-3-of-integrating-the-generic-resource-ui-include-the-kcp-workspace-path-in-the-graphql-gateway-url).
4. Provide the bearer token for requests to the GraphQL gateway. See [Step 4 of integrating the Generic Resource UI: authenticate GraphQL gateway requests with a bearer token](#step-4-of-integrating-the-generic-resource-ui-authenticate-graphql-gateway-requests-with-a-bearer-token).

### Step 1 of integrating the Generic Resource UI: register it in the portal with a ContentConfiguration CR

To register the Generic Resource UI with the portal, create a `ContentConfiguration` CR. The CR below adds a Luigi node "My Resources" that opens the list view of `MyResource` resources. It also adds a hidden child node for the detail view of a single resource:

```yaml
apiVersion: ui.platform-mesh.io/v1alpha1
kind: ContentConfiguration
metadata:
  name: my-resources
  labels:
    ui.platform-mesh.io/entity: workspaces_workspace
spec:
  inlineConfiguration:
    contentType: json
    content: |
      {
        "name": "my-resources",
        "luigiConfigFragment": {
          "data": {
            "nodes": [
              {
                "pathSegment": "myresources",
                "label": "My Resources",
                "icon": "database",
                "url": "https://{context.organization}.portal.example.com/ui/generic-resource/#/",
                "context": {
                  "resourceDefinition": {
                    "group": "example.com",
                    "version": "v1",
                    "kind": "MyResource",
                    "plural": "myresources",
                    "singular": "myresource",
                    "scope": "Namespaced"
                  }
                },
                "children": [
                  {
                    "pathSegment": ":resourceId",
                    "hideFromNav": true,
                    "url": "https://{context.organization}.portal.example.com/ui/generic-resource/#/:resourceId"
                  }
                ]
              }
            ]
          }
        }
      }
```

The Generic Resource UI itself has no `:resourceId` route parameter. Its detail routes are `:name` and `:namespace/:name`. For all routes, see [Routes of the Generic Resource UI (hash-based URL structure)](#routes-of-the-generic-resource-ui-hash-based-url-structure).

### Step 2 of integrating the Generic Resource UI: define the resourceDefinition in the Luigi node context

The portal passes `resourceDefinition` and `portalContext` to the Generic Resource UI through the Luigi context. Set `resourceDefinition` in the `context` of the Luigi node in the `ContentConfiguration` CR, as in this example:

```json
"context": {
  "resourceDefinition": {
    "group": "example.com",
    "version": "v1",
    "kind": "MyResource",
    "plural": "myresources",
    "singular": "myresource",
    "scope": "Namespaced"
  }
}
```

The Generic Resource UI constructs its GraphQL type names from the resource definition. For details, see [GraphQL type name conventions of the Generic Resource UI](#graphql-type-name-conventions-of-the-generic-resource-ui).

Some resources, such as AccountInfo, live in a parent KCP workspace. For these resources, also set `readFromParentKcpPath: true` in the `resourceDefinition`. For details, see [Read a resource from the parent KCP workspace with readFromParentKcpPath](#read-a-resource-from-the-parent-kcp-workspace-with-readfromparentkcppath).

### Step 3 of integrating the Generic Resource UI: include the KCP workspace path in the GraphQL gateway URL

The Generic Resource UI connects to a Kubernetes GraphQL gateway that exposes CRDs as GraphQL types. For multi-workspace scenarios, the GraphQL gateway URL includes the KCP workspace path, for example `root:orgs:sap:workspaces:my-workspace`:

```
https://portal.example.com/api/kubernetes-graphql-gateway/root:orgs:sap:workspaces:my-workspace/graphql
```

### Step 4 of integrating the Generic Resource UI: authenticate GraphQL gateway requests with a bearer token

The Generic Resource UI authenticates its requests to the GraphQL gateway with a bearer token. It sends these headers:

```typescript
headers: {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
```

The token is passed to the Generic Resource UI through the Luigi context or the fallback config.

## Portal integration of the Generic Resource UI as a Luigi micro frontend

### How the Generic Resource UI integrates with the portal through Luigi

The Generic Resource UI is designed as a Luigi micro frontend. It integrates with the portal in three ways:

1. **Context passing**: The portal passes `resourceDefinition` and `portalContext` through the Luigi context.
2. **Navigation**: Luigi handles routing between the list view and the detail view.
3. **Dialogs**: Create and edit modals can use the Luigi dialog service.

### Routes of the Generic Resource UI (hash-based URL structure)

The Generic Resource UI uses hash-based routing with these routes:

| Route                 | View   | Description                                   |
| --------------------- | ------ | --------------------------------------------- |
| `/#/`                 | List   | Resource list view                            |
| `/#/:name`            | Detail | Resource detail view                          |
| `/#/:namespace/:name` | Detail | Resource detail view of a namespaced resource |
| `/#/create`           | Create | Create resource page                          |

### How the Generic Resource UI loads resources after a Luigi navigation click

When a user clicks a Luigi node in the portal navigation, the portal updates the Luigi context for the Generic Resource UI. The Generic Resource UI then introspects the schema through the GraphQL gateway and loads the list view or the detail view:

```
Portal Navigation → Luigi Node Click
       ↓
Luigi Context Update → Generic Resource UI
       ↓
Schema Introspection → GraphQL Gateway
       ↓
Resource Loading → List/Detail View
```

## GraphQL integration of the Generic Resource UI

### GraphQL operations the Generic Resource UI sends to the gateway

The Generic Resource UI uses the GraphQL operation patterns below. The examples show the operations for the example resource `MyResource` in the API group `example.com`, version `v1`. Where an example contains `{ ... }`, the field selection is not written out in this guide.

#### GraphQL query the Generic Resource UI uses to list resources

The Generic Resource UI sends this query to the GraphQL gateway to list the resources of a kind, optionally in a namespace. In this example, `field1` and `field2` are placeholders for the spec fields of the resource:

```graphql
query ListResources($namespace: String) {
  example_com {
    v1 {
      MyResources(namespace: $namespace) {
        resourceVersion
        items {
          metadata {
            name
            namespace
            uid
            creationTimestamp
            labels
          }
          spec {
            field1
            field2
          }
          status {
            conditions {
              type
              status
              reason
              message
              lastTransitionTime
            }
          }
        }
      }
    }
  }
}
```

#### GraphQL query the Generic Resource UI uses to get a single resource

The Generic Resource UI sends this query to the GraphQL gateway to read one resource by name and, optionally, namespace. In this example, `{ ... }` marks the field selections of `metadata`, `spec` and `status`, which are not written out:

```graphql
query GetResource($name: String!, $namespace: String) {
  example_com {
    v1 {
      MyResource(name: $name, namespace: $namespace) {
        metadata { ... }
        spec { ... }
        status { ... }
      }
    }
  }
}
```

#### GraphQL mutation the Generic Resource UI uses to create a resource

The Generic Resource UI sends this mutation to the GraphQL gateway to create a resource. The input type name is the fully qualified GraphQL type name followed by `_Input`, here `ExampleComV1MyResource_Input`:

```graphql
mutation CreateResource($object: ExampleComV1MyResource_Input!) {
  example_com {
    v1 {
      createMyResource(object: $object) {
        __typename
      }
    }
  }
}
```

#### GraphQL mutation the Generic Resource UI uses to update a resource

The Generic Resource UI sends this mutation to the GraphQL gateway to update a resource by name and, optionally, namespace. The input type name is the fully qualified GraphQL type name followed by `_Input`, here `ExampleComV1MyResource_Input`:

```graphql
mutation UpdateResource(
  $name: String!
  $namespace: String
  $object: ExampleComV1MyResource_Input!
) {
  example_com {
    v1 {
      updateMyResource(name: $name, namespace: $namespace, object: $object) {
        __typename
      }
    }
  }
}
```

#### GraphQL mutation the Generic Resource UI uses to delete a resource

The Generic Resource UI sends this mutation to the GraphQL gateway to delete a resource by name and, optionally, namespace:

```graphql
mutation DeleteResource($name: String!, $namespace: String) {
  example_com {
    v1 {
      deleteMyResource(name: $name, namespace: $namespace)
    }
  }
}
```

#### GraphQL query the Generic Resource UI uses to get the YAML of a resource

The Generic Resource UI sends this query to the GraphQL gateway to get a resource as YAML by name and, optionally, namespace:

```graphql
query GetResourceYaml($name: String!, $namespace: String) {
  example_com {
    v1 {
      MyResourceYaml(name: $name, namespace: $namespace)
    }
  }
}
```

### Watch resource changes in real time with GraphQL subscriptions over SSE

The Generic Resource UI receives real-time updates of resources from the GraphQL gateway through GraphQL subscriptions over Server-Sent Events (SSE). In this example for `MyResource`, the subscription field is `example_com_v1_myresources`, and `{ ... }` marks the field selections of `spec` and `status`, which are not written out:

```graphql
subscription WatchResources($resourceVersion: String!, $namespace: String) {
  example_com_v1_myresources(resourceVersion: $resourceVersion, namespace: $namespace) {
    type
    object {
      metadata { name namespace uid }
      spec { ... }
      status { ... }
    }
  }
}
```

The `type` field of a subscription event has one of these values:

- `ADDED`: New resource created
- `MODIFIED`: Resource updated
- `DELETED`: Resource deleted

### GraphQL schema introspection query of the Generic Resource UI

The Generic Resource UI introspects the GraphQL schema of the gateway to discover the fields of a resource. In this query, `{ ... }` in `ofType` and `type` marks field selections that are not written out in this guide:

```graphql
query IntrospectType($typeName: String!) {
  __type(name: $typeName) {
    name
    kind
    fields {
      name
      description
      type {
        name
        kind
        ofType { name kind ofType { ... } }
      }
    }
    inputFields {
      name
      type { ... }
    }
  }
}
```

### GraphQL type name conventions of the Generic Resource UI

The Generic Resource UI constructs GraphQL type names from the resource definition:

| Resource                                 | GraphQL Type                        |
| ---------------------------------------- | ----------------------------------- |
| `core.platform-mesh.io/v1alpha1/Account` | `CorePlatformMeshIoV1alpha1Account` |
| `apis.kcp.io/v1alpha2/APIBinding`        | `ApisKcpIoV1alpha2APIBinding`       |
| Core API `v1/ConfigMap`                  | `V1ConfigMap`                       |

Core API types also get the version prefix. The input type for create and update mutations is the GraphQL type name followed by `_Input`, for example `ExampleComV1MyResource_Input`.

## KCP multi-workspace support in the Generic Resource UI

### Read a resource from the parent KCP workspace with readFromParentKcpPath

Some resources, such as AccountInfo, live in a parent KCP workspace. To make the Generic Resource UI query the parent workspace, set `readFromParentKcpPath: true` in the `resourceDefinition`:

```json
{
  "resourceDefinition": {
    "group": "core.platform-mesh.io",
    "kind": "AccountInfo",
    "readFromParentKcpPath": true
  }
}
```

With `readFromParentKcpPath: true`, the Generic Resource UI removes the segment after the last colon from the KCP path in the GraphQL gateway URL:

- Original: `root:orgs:sap:workspaces:my-workspace`
- Parent: `root:orgs:sap:workspaces`

## Apollo Client configuration in the Generic Resource UI

### Configure Apollo Client links (HTTP and SSE) for the GraphQL gateway

The Generic Resource UI configures Apollo Client with two links to the GraphQL gateway. Queries and mutations go over HTTP through the `HttpLink` of apollo-angular, created with `HttpLink.create({})`. Subscriptions go over SSE through `SSELink`, which takes graphql-sse `ClientOptions` with `url`. A `split` on the operation type sends subscriptions to the SSE link and all other operations to the HTTP link:

```typescript
// HTTP for queries and mutations (apollo-angular HttpLink)
const http = httpLink.create({});

// SSE for subscriptions (graphql-sse ClientOptions)
const sseLink = new SSELink({
  url: gatewayUrl,
  headers: { Authorization: `Bearer ${token}` },
});

// Split based on operation type
const link = split(
  ({ query }) => {
    const definition = getMainDefinition(query);
    return (
      definition.kind === 'OperationDefinition' &&
      definition.operation === 'subscription'
    );
  },
  sseLink,
  http,
);
```

### How the Generic Resource UI handles GraphQL errors from Apollo Client

The Generic Resource UI catches GraphQL errors and displays them as toasts. The snippet below shows the error handling in the request pipeline: it logs the error message to the console and rethrows the error:

```typescript
catchError((error: ApolloError) => {
  console.error('GraphQL error:', error.message);
  return throwError(() => error);
});
```

## Service integration points of the Generic Resource UI

### ContextService: Luigi context and configuration of the Generic Resource UI

`ContextService` handles the Luigi context and the configuration of the Generic Resource UI. It initializes the context from Luigi or from the fallback config:

```typescript
// Initialize context from Luigi or fallback
contextService.initialize();
```

During initialization, `ContextService` reads the namespace from the URL with its private method `getNamespaceFromUrl()`. `ContextService` has no `updateNamespaceFromUrl` method.

### SchemaService: GraphQL schema introspection in the Generic Resource UI

`SchemaService` introspects the GraphQL schema of the gateway to get type information:

```typescript
// Get type information
schemaService.introspectType(typeName, context, readFromParentKcpPath);
```

### GenericResourceService: CRUD operations on resources in the Generic Resource UI

`GenericResourceService` performs the CRUD operations on resources. In the examples, `resourceService` is the injected `GenericResourceService` instance:

```typescript
// List resources
resourceService.list(resourceDefinition, fieldAnalysis, context);

// Get single resource (namespace comes from context.namespaceId)
resourceService.read(
  resourceName,
  resourceDefinition,
  fieldAnalysis,
  context,
  readFromParentKcpPath, // default: false
);

// Create resource
resourceService.create(resource, resourceDefinition, context, dryRun); // dryRun default: false

// Update resource (name comes from resource.metadata.name, namespace from the context)
resourceService.update(resource, resourceDefinition, context, dryRun); // dryRun default: false

// Delete resource (namespace comes from context.namespaceId)
resourceService.delete(resourceName, resourceDefinition, context);
```
