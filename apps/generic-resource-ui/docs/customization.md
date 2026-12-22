# Customizing the Generic Resource UI

Guide to customizing the behavior and appearance of the Generic Resource UI.

## UI configuration options of the Generic Resource UI

The Generic Resource UI reads its UI configuration from a `ui` block. The `ui` block only reaches the app through the config file (`ConfigService.toResourceNodeContext`). When the context comes from Luigi, `ContextService.toResourceNodeContext` does not copy the `ui` block, so `ui` settings in the Luigi context have no effect.

```json
{
  "ui": {
    "title": "My Custom Title",
    "showCreateButton": true,
    "showDeleteButton": true,
    "showEditButton": true,
    "showYamlPanel": true,
    "defaultPageSize": 20
  }
}
```

### Available `ui` configuration options in the Generic Resource UI

Set these options in the `ui` block of the Generic Resource UI config file:

| Option             | Type    | Default       | Description                 |
| ------------------ | ------- | ------------- | --------------------------- |
| `title`            | string  | Resource kind | Custom page title           |
| `showCreateButton` | boolean | true          | Show/hide create button     |
| `showDeleteButton` | boolean | true          | Show/hide delete button     |
| `showEditButton`   | boolean | true          | Show/hide edit button       |
| `showYamlPanel`    | boolean | true          | Show/hide YAML panel toggle |
| `defaultPageSize`  | number  | 20            | Rows per page in list view  |

### Example: make the Generic Resource UI a read-only view

To make the Generic Resource UI read-only, set this `ui` configuration in the config file. It hides the create, edit and delete buttons:

```json
{
  "ui": {
    "showCreateButton": false,
    "showEditButton": false,
    "showDeleteButton": false
  }
}
```

### Example: set a custom page title in the Generic Resource UI

To replace the default page title (the resource kind), set `ui.title` in the config file of the Generic Resource UI:

```json
{
  "ui": {
    "title": "Platform Accounts"
  }
}
```

## Ready status detection in the Generic Resource UI

The Generic Resource UI automatically detects the ready status of a resource from several patterns in the resource's `status`.

### Supported status patterns for ready status detection

The Generic Resource UI recognizes these patterns:

1. **Conditions Pattern**

   ```yaml
   status:
     conditions:
       - type: Ready
         status: 'True'
   ```

2. **Phase Pattern**

   ```yaml
   status:
     phase: Running
   ```

3. **Ready Field Pattern**

   ```yaml
   status:
     ready: true
   ```

4. **State Pattern**
   ```yaml
   status:
     state: active
   ```

### Ready status values and their colors

The Generic Resource UI maps the detected status value to one of these categories:

| Category             | Values                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------- |
| Ready (Green)        | ready, active, running, succeeded, healthy, available, bound, complete, completed, true      |
| Not Ready (Red)      | failed, error, terminated, unhealthy, unavailable, false, crashloopbackoff, imagepullbackoff |
| In Progress (Yellow) | pending, waiting, terminating, unknown, warning, degraded                                    |
| Informative (Blue)   | creating, updating, provisioning, scaling, initializing                                      |

## List view column priority in the Generic Resource UI

The Generic Resource UI automatically selects the columns of the list view based on field priority.

### Spec field priority for list view columns

In the Generic Resource UI list view, spec fields are prioritized in this order:

1. `displayName`
2. `type`
3. `status`
4. `phase`
5. `state`
6. `description`
7. `provider`
8. `version`

Up to 5 spec fields are shown in the list view.

### Status field columns in the list view

In the Generic Resource UI list view, status field columns are chosen automatically. Up to 3 status fields are shown, plus conditions if available.

## Nested object icons in the Generic Resource UI

The Generic Resource UI (`IconMapperService`) maps icons to nested objects automatically, based on field names:

| Field Pattern                    | Icon            |
| -------------------------------- | --------------- |
| account, user                    | customer        |
| organization, org                | org-chart       |
| cluster                          | it-host         |
| namespace, ns                    | folder          |
| spec                             | document        |
| config                           | settings        |
| status, state, health, condition | status-positive |
| reference, ref                   | chain-link      |
| binding                          | connected       |
| export                           | upload          |
| permission                       | shield          |
| security, auth                   | locked          |
| network, dns, endpoint           | world           |
| cloud, provider, aws, azure, gcp | cloud           |
| storage, volume                  | database        |
| secret                           | key             |
| certificate, cert                | shield          |
| webhook                          | notification-2  |
| default                          | puzzle          |

The default icon of `IconMapperService` is `puzzle`. The `detail-view` icon is only used for fallback nested info that is created from the data.

## Field display formatting in the Generic Resource UI

### URL detection and clickable links

In the Generic Resource UI, fields containing URLs are automatically:

- Made clickable with chain-link icon
- Truncated with "Show full URL" expansion
- Copyable via copy button

### Path detection and breadcrumb formatting

In the Generic Resource UI, fields named `path` or ending with `path` are:

- Formatted as breadcrumbs (colons/slashes → arrows)
- Copyable via copy button

### Long value handling with expandable details

In the Generic Resource UI, values over 60 characters or containing newlines are:

- Displayed as expandable details
- Expanded to the full content on click
- Handled specially for certificates and JSON

### Copyable fields with copy buttons

In the Generic Resource UI, fields matching these patterns get copy buttons:

- Contains `id`, `uid`, `uuid`
- Named `name`, `clusterId`

## Empty field handling in the Generic Resource UI

### Empty nested objects hidden by default in the Generic Resource UI

The Generic Resource UI hides empty nested objects by default. Hidden are:

- Objects with only null/undefined values
- Objects with empty nested children
- Empty arrays

### Show hidden empty fields in the Generic Resource UI

In the Generic Resource UI, click "Show N hidden empty fields" (N is the number of hidden fields) in a section header to reveal empty optional nested objects and fields with null values. The object structure is kept so you can see it for reference.

## Form field generation in the Generic Resource UI

### Required fields in the create form

The Generic Resource UI marks form fields as required based on the GraphQL schema:

- `NonNull` types become required
- `name` is always required
- `namespace` required for namespaced resources

### Fields included in the generated create form

The form generator of the Generic Resource UI only adds the `name` field and the required spec fields to the form. Optional fields such as `displayName`, `description` and `type` are not added automatically.

### Switch between form mode and YAML mode

In the Generic Resource UI, users can toggle between:

- **Form Mode**: Structured input fields
- **YAML Mode**: Raw YAML editor with syntax highlighting

Changes sync bidirectionally between form mode and YAML mode.

## YAML templates for creating resources in the Generic Resource UI

### Auto-generated YAML create template

When creating resources, the Generic Resource UI generates a YAML template:

```yaml
apiVersion: example.com/v1
kind: MyResource
metadata:
  name: ''
  # namespace: default  # For namespaced resources
spec:
  # Required fields listed here
  requiredField: ''
```

### Contents of the auto-generated YAML create template

The YAML template that the Generic Resource UI generates when creating resources includes:

- `apiVersion` and `kind` from `resourceDefinition`
- `metadata.name` (required)
- `metadata.namespace` (if namespaced)
- All required spec fields
- Comments for optional common fields

## Theming the Generic Resource UI

The Generic Resource UI uses SAP Fundamental NGX components with the SAP Horizon theme.

### CSS variables for theming the Generic Resource UI

Key CSS variables for customizing the Generic Resource UI:

```css
/* Colors */
--sapTextColor
--sapContent_LabelColor
--sapLinkColor
--sapPositiveColor
--sapNegativeColor
--sapWarningColor
--sapInformativeColor

/* Backgrounds */
--sapBackgroundColor
--sapGroup_ContentBackground
--sapList_Hover_Background

/* Borders */
--sapGroup_TitleBorderColor
--sapGroup_ContentBorderColor

/* Typography */
--sapFontFamily
--sapFontMonospacedFamily
```

### Component styling with scoped `:host` styles

Components of the Generic Resource UI use scoped styles with the `:host` selector:

```css
:host {
  display: block;
}

.custom-class {
  color: var(--sapTextColor);
}
```

## Namespace handling in the Generic Resource UI

### Namespace resolution order: Luigi context, URL parameter, config file

The Generic Resource UI resolves the namespace as follows.

With a Luigi context, the order is:

1. Luigi `nodeParams.namespace`
2. Luigi context `namespaceId`
3. URL query parameter (`?namespace=kube-system`) as a fallback

When the app falls back to the config file, the URL query parameter (`?namespace=kube-system`) overrides the config file `namespaceId`.

### Override the namespace with the ?namespace URL query parameter

Set the namespace of the Generic Resource UI via the URL:

```
https://portal.example.com/ui/generic-resource/#/?namespace=kube-system
```

With a Luigi context, the URL query parameter is only used when neither Luigi `nodeParams.namespace` nor the context `namespaceId` is set. When the app falls back to the config file, the URL query parameter overrides the config file `namespaceId`.

## KCP workspace support in the Generic Resource UI

### Read resources from the parent KCP workspace with readFromParentKcpPath

For entity resources in parent workspaces, set `readFromParentKcpPath` in the `resourceDefinition` of the Generic Resource UI:

```json
{
  "resourceDefinition": {
    "readFromParentKcpPath": true
  }
}
```

This strips the last colon-separated KCP path segment when querying, for example:

- `root:orgs:sap:workspaces:my-workspace` → `root:orgs:sap:workspaces`
- `root:orgs:sap:workspaces` → `root:orgs:sap`

### When to use readFromParentKcpPath (for example AccountInfo in child workspaces)

Set `resourceDefinition.readFromParentKcpPath: true` in the Generic Resource UI for AccountInfo and similar resources that:

- Are created at organization level
- Need to be viewed from child workspaces
- Reference the parent workspace's data

## Extending the Generic Resource UI

### Add custom components to the Generic Resource UI

1. Create the component in `src/app/components/shared/`.
2. Use the standalone component pattern.
3. Import it in the parent component.
4. Follow OnPush change detection.

### Add custom services to the Generic Resource UI

1. Create the service in `src/app/services/`.
2. Use `@Injectable({ providedIn: 'root' })`.
3. Inject it via the constructor.

### Add state (actions, reducer, effects, selectors) to the Generic Resource UI

1. Create an action file in `src/app/state/{feature}/`.
2. Create a reducer with handlers.
3. Create effects for async operations.
4. Create selectors for derived state.
5. Register the state in `app.config.ts`.
