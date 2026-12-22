# Generic Resource UI features reference

Complete reference of all Generic Resource UI features.

## Generic Resource UI list view

### Dynamic column generation in the Generic Resource UI list view

The Generic Resource UI list view automatically generates columns from GraphQL schema introspection:

- **Core Columns**: Name, Namespace (for namespaced resources), Age (relative time)
- **Scalar Spec Fields**: Up to 5 relevant spec fields, chosen by priority
- **Status Fields**: Up to 3 status fields, plus conditions if available
- **Ready Status Badge**: Visual indicator of resource health

### Priority of spec field columns in the Generic Resource UI list view

The Generic Resource UI list view shows up to 5 scalar spec fields as columns. It picks spec fields in this order of priority:

1. `displayName`
2. `type`
3. `status`
4. `phase`
5. `state`
6. `description`
7. `provider`
8. `version`

### Real-time updates in the Generic Resource UI list view

The Generic Resource UI list view stays up to date without a page refresh:

- WebSocket subscriptions for ADDED, MODIFIED and DELETED events
- Automatic list synchronization without a page refresh
- Resource version tracking for efficient updates

### Filtering, search and sorting in the Generic Resource UI list view

The Generic Resource UI list view offers these ways to narrow down and order resources:

- **Namespace Filtering**: Filter by namespace for namespaced resources
- **Label Selector**: Filter by Kubernetes label selectors (e.g., `app=nginx,env=prod`)
- **Search**: Client-side filtering by a search term across all visible columns
- **Sortable Columns**: Click a column header to sort (for string and integer fields)

### Pagination in the Generic Resource UI list view

The Generic Resource UI list view supports pagination:

- Configurable page size
- Server-side pagination support

## Generic Resource UI detail view

### Automatic section generation in the Generic Resource UI detail view

The Generic Resource UI detail view automatically splits a resource into three sections: Metadata (name, UID, labels, annotations and so on), Spec (the resource's spec fields) and Status (status fields and a Kubernetes Conditions table). Each section is described below.

#### Metadata section of the Generic Resource UI detail view

The Metadata section of the Generic Resource UI detail view shows:

- Name, UID, Resource Version
- Creation and Deletion Timestamps
- Labels (as badges)
- Annotations
- Generation
- Owner References
- Finalizers

#### Spec section of the Generic Resource UI detail view

The Spec section of the Generic Resource UI detail view shows the resource's spec fields:

- Scalar fields are displayed as key-value pairs.
- Complex and nested fields are displayed as collapsible sections.
- Empty fields are hidden by default. A "Show X hidden empty fields" toggle shows them.

#### Status section and Kubernetes Conditions table of the Generic Resource UI detail view

The Status section of the Generic Resource UI detail view shows:

- Scalar status fields
- A special table for Kubernetes Conditions with these columns:
  - Type, Status, Reason, Message, Last Transition
  - Color-coded status indicators

The Last Transition column shows `lastTransitionTime` with the Angular date pipe in `short` format, not as relative time.

### Nested object display in the Generic Resource UI detail view

The Generic Resource UI detail view displays nested objects as follows:

- Recursive display up to 3 levels deep
- Collapsible sections with icons
- Icons mapped automatically based on the field name
- URL detection with clickable links
- Path detection with breadcrumb formatting

### Ready Status Badge in the Generic Resource UI

The Generic Resource UI detects the Ready status of a resource automatically from multiple patterns:

- **Conditions**: `status.conditions[].type === 'Ready'` or `'Available'`
- **Phase**: `status.phase` matches ready phases (Ready, Running, Active, etc.)
- **Ready Field**: Direct `status.ready` boolean
- **State**: `status.state` matches ready states

The Ready Status Badge shows one of these status types:

| Status type   | Color                                          |
| ------------- | ---------------------------------------------- |
| `ready`       | green                                          |
| `not-ready`   | red                                            |
| `in-progress` | yellow                                         |
| `unknown`     | blue (the `informative` status of Fundamental) |

### YAML panel in the Generic Resource UI detail view

The Generic Resource UI detail view has a YAML panel:

- Slide-out panel showing the complete raw YAML of the resource
- Monaco editor with syntax highlighting
- Copy to clipboard button
- Download as a `.yaml` file
- Toggled from the header toolbar

### Live updates in the Generic Resource UI detail view

The Generic Resource UI detail view keeps the displayed resource up to date:

- Watches the resource for changes via GraphQL subscriptions
- Automatic refresh on MODIFIED events
- Visual indication of updates

## Creating and editing resources in the Generic Resource UI

### Auto-generated create and edit form in the Generic Resource UI

The Generic Resource UI generates the create and edit form automatically:

- Required fields are detected automatically from the GraphQL schema.
- Names are validated as Kubernetes-compliant RFC 1123 DNS labels (maximum 63 characters).
- A Namespace field is included for namespaced resources.

### Fields in the Generic Resource UI create and edit form

The Generic Resource UI create and edit form contains these fields:

- **Name**: Always required, read-only in edit mode
- **Namespace**: For namespaced resources
- **Required spec fields**: Only required spec fields are included in the form. Optional fields such as `displayName`, `description` or `type` are not added to the form.

### YAML editor in the Generic Resource UI create and edit form

The Generic Resource UI create and edit form includes a YAML editor:

- Toggle between form editing and raw YAML editing
- Monaco editor with YAML syntax highlighting
- Bidirectional sync between form and YAML
- Pre-populated template for new resources

### Validation in the Generic Resource UI create and edit form

The Generic Resource UI create and edit form validates input:

- Real-time form validation
- Kubernetes name format enforcement as an RFC 1123 DNS label, using the regex `/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/`:
  - Lowercase only
  - Starts and ends with an alphanumeric character
  - Only lowercase letters, numbers and hyphens allowed
  - Length of 1 to 63 characters
- Required field indicators

### Dry-run option in the Generic Resource UI create and edit form

The Generic Resource UI create and edit form offers a dry-run option:

- Validate changes without saving
- Server-side validation feedback

## Deleting resources in the Generic Resource UI

### Delete confirmation dialog in the Generic Resource UI

When you delete a resource, the Generic Resource UI shows a confirmation dialog:

- Modal confirmation to prevent accidental deletion
- Clear display of the name of the resource being deleted
- Warning that the action cannot be undone
- Cancel and Confirm buttons

## Data display components in the Generic Resource UI

### How field values are formatted by data type (Value Cell component)

The Value Cell component of the Generic Resource UI formats values by data type:

| Data type | Formatting                                |
| --------- | ----------------------------------------- |
| Strings   | Truncated with "..." for long values      |
| Numbers   | Tabular numeric formatting                |
| Booleans  | Check/X icons with color coding           |
| Dates     | Relative time display, full date on hover |
| URLs      | Clickable links with a chain-link icon    |
| Objects   | "[Object]" placeholder                    |
| Arrays    | "[N items]" count display                 |

### How Kubernetes labels are displayed in the Generic Resource UI

The Generic Resource UI displays Kubernetes labels as follows:

- Rendered as badges/chips
- Configurable maximum number of visible labels
- "Show more" expansion

### Copy to clipboard button in the Generic Resource UI

The Generic Resource UI provides a copy button for values:

- One-click copy to clipboard
- Available for IDs, UIDs, paths and URLs
- Visual feedback on copy

### Kubernetes Conditions table formatting in the Generic Resource UI

The Generic Resource UI formats Kubernetes conditions in a special table:

- Type column with a status icon
- Color-coded status: True = green, False = red, Unknown = blue (the `informative` status)
- Reason and Message columns
- Last Transition column showing `lastTransitionTime` with the Angular date pipe in `short` format

## Status color coding in the Generic Resource UI

### Status values shown in green (positive) in the Generic Resource UI

In the status color coding of the Generic Resource UI, these values are shown in green (positive):

`ready`, `active`, `running`, `succeeded`, `healthy`, `available`, `bound`, `complete`, `completed`, `true`

### Status values shown in red (negative) in the Generic Resource UI

In the status color coding of the Generic Resource UI, these values are shown in red (negative):

`failed`, `error`, `terminated`, `unhealthy`, `unavailable`, `false`, `crashloopbackoff`, `imagepullbackoff`, `errimagepull`

### Status values shown in yellow (warning) in the Generic Resource UI

In the status color coding of the Generic Resource UI, these values are shown in yellow (warning):

`pending`, `waiting`, `terminating`, `unknown`, `warning`, `degraded`

In the Ready Status Badge and the Kubernetes Conditions table, Unknown is shown in blue (the `informative` status).

### Status values shown in blue (informative) in the Generic Resource UI

In the status color coding of the Generic Resource UI, these values are shown in blue (informative):

`creating`, `updating`, `provisioning`, `scaling`, `initializing`

The Ready Status Badge shows its `in-progress` status type in yellow.

## Navigation in the Generic Resource UI

### Navigating from the list view to the detail view in the Generic Resource UI

In the Generic Resource UI, you open a resource's detail view from the list view:

- Click the resource name to navigate to the detail view.
- Detail routes: `:name` and `:namespace/:name`
- Luigi navigation integration

### Actions in the Generic Resource UI detail view

The Generic Resource UI detail view offers these actions:

- **Edit**: Opens the edit modal with the current resource data
- **Delete**: Opens the confirmation dialog
- **YAML**: Toggles the YAML panel
- **Back**: Returns to the list view

## Responsive design of the Generic Resource UI

The Generic Resource UI adapts to different screen sizes:

- Adapts to different screen sizes
- The YAML panel adjusts its width on mobile
- Collapsible sections for nested data
- Horizontal scrolling for wide tables
