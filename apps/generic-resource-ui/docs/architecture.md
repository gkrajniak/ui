# Generic Resource UI architecture

This document gives an overview of the Generic Resource UI architecture: its components, its NgRx state management, its services, the Angular patterns it uses, and its file structure.

## High-level architecture of the Generic Resource UI

The Generic Resource UI is a micro frontend that runs inside the Luigi-based Portal. It has three views: List View, Detail View and Create/Edit. These views use an NgRx store with four state slices: Context, Schema, Resources and UI. The store relies on four services: Context, Schema, Resource and Field Analyzer. These services talk to the GraphQL Gateway, and the GraphQL Gateway talks to Kubernetes.

```
┌─────────────────────────────────────────────────────────────────┐
│                         Portal (Luigi)                          │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Generic Resource UI (Microfrontend)           │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐    │  │
│  │  │  List View  │  │ Detail View │  │  Create/Edit    │    │  │
│  │  └──────┬──────┘  └──────┬──────┘  └────────┬────────┘    │  │
│  │         │                │                   │             │  │
│  │  ┌──────┴────────────────┴───────────────────┴──────┐      │  │
│  │  │              NgRx Store (State Management)        │      │  │
│  │  │  ┌─────────┐ ┌────────┐ ┌───────────┐ ┌────────┐ │      │  │
│  │  │  │ Context │ │ Schema │ │ Resources │ │   UI   │ │      │  │
│  │  │  └─────────┘ └────────┘ └───────────┘ └────────┘ │      │  │
│  │  └──────────────────────┬────────────────────────────┘      │  │
│  │                         │                                   │  │
│  │  ┌──────────────────────┴────────────────────────────┐      │  │
│  │  │                    Services                        │      │  │
│  │  │  Context │ Schema │ Resource │ Field Analyzer      │      │  │
│  │  └──────────────────────┬────────────────────────────┘      │  │
│  └─────────────────────────┼─────────────────────────────────┘  │
│                            │                                     │
└────────────────────────────┼─────────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │  GraphQL Gateway │
                    └────────┬────────┘
                             │
                    ┌────────┴────────┐
                    │   Kubernetes    │
                    └─────────────────┘
```

## Component architecture of the Generic Resource UI

### Container components (smart components) in the Generic Resource UI

These Generic Resource UI components connect to the NgRx store and orchestrate the views:

| Component                     | Purpose                          |
| ----------------------------- | -------------------------------- |
| `ResourceListViewComponent`   | List page with table and filters |
| `ResourceDetailViewComponent` | Detail page with sections        |
| `CreateResourcePageComponent` | Standalone create page           |

### Feature components (UI components) in the Generic Resource UI

These Generic Resource UI components render parts of the list and detail views. Feature components receive their data via inputs. `ListFiltersComponent` is the exception: it reads from the NgRx store and dispatches actions to it.

| Component                | Purpose                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `ResourceTableComponent` | Renders list table with columns                                                                                             |
| `ListFiltersComponent`   | Name search input and a Clear Filters button. Reads from the NgRx store and dispatches `setSearchFilter` and `clearFilters` |
| `SpecSectionComponent`   | Displays spec fields                                                                                                        |
| `StatusSectionComponent` | Displays status with conditions                                                                                             |
| `DataSectionComponent`   | Displays root-level fields (ConfigMap data)                                                                                 |
| `YamlPanelComponent`     | Monaco editor YAML display                                                                                                  |

### Modal (dialog) components in the Generic Resource UI

These Generic Resource UI dialog components handle user interactions:

| Component                          | Purpose                          |
| ---------------------------------- | -------------------------------- |
| `CreateEditModalComponent`         | Form/YAML editor for create/edit |
| `DeleteConfirmationModalComponent` | Confirm deletion dialog          |

### Shared (reusable) display components in the Generic Resource UI

These are the reusable display components of the Generic Resource UI:

| Component                      | Purpose                              |
| ------------------------------ | ------------------------------------ |
| `ReadyStatusBadgeComponent`    | Visual ready status indicator        |
| `ValueCellComponent`           | Value formatting (URLs, paths, etc.) |
| `LabelsDisplayComponent`       | Renders labels as badges             |
| `CopyButtonComponent`          | One-click copy to clipboard          |
| `NestedObjectSectionComponent` | Collapsible nested objects           |
| `NestedObjectCardComponent`    | Card-based nested display            |
| `MonacoYamlViewerComponent`    | Monaco YAML syntax highlighting      |

### Component hierarchy of the Generic Resource UI

This tree shows how the Generic Resource UI components nest, starting at `AppComponent`. `SpecSectionComponent` uses `ValueCellComponent` and `NestedObjectSectionComponent`. `CreateResourcePageComponent` does not use `CreateEditModalComponent`. It uses `MonacoYamlViewerComponent` and the YAML utilities.

```
AppComponent
├── RouterOutlet
│   ├── ResourceListViewComponent
│   │   ├── ListFiltersComponent
│   │   └── ResourceTableComponent
│   │       └── ReadyStatusBadgeComponent
│   │
│   ├── ResourceDetailViewComponent
│   │   ├── DataSectionComponent
│   │   │   └── NestedObjectSectionComponent
│   │   ├── SpecSectionComponent
│   │   │   ├── ValueCellComponent
│   │   │   └── NestedObjectSectionComponent
│   │   ├── StatusSectionComponent
│   │   │   └── (Conditions table)
│   │   └── YamlPanelComponent
│   │       └── MonacoYamlViewerComponent
│   │
│   └── CreateResourcePageComponent
│       └── MonacoYamlViewerComponent
│
└── DeleteConfirmationModalComponent
```

## NgRx state management in the Generic Resource UI

### NgRx state tree structure (AppState) of the Generic Resource UI

The Generic Resource UI NgRx store has four state slices: `context`, `schema`, `resources` and `ui`.

```typescript
interface AppState {
  context: ContextState; // Luigi context & config
  schema: SchemaState; // GraphQL introspection results
  resources: ResourcesState; // Resource list & detail data
  ui: UiState; // UI state (filters, modals)
}
```

### NgRx context state (ContextState) and context actions

The context slice of the Generic Resource UI NgRx store holds the Luigi context and config:

```typescript
interface ContextState {
  context: ResourceNodeContext | null;
  isInitialized: boolean;
  originalGatewayUrl: string | null;
}
```

**Context actions:**

- `contextInitialized` - Initial Luigi context received
- `contextUpdated` - Context updated
- `setNamespace` - Update current namespace

### NgRx schema state (SchemaState), schema actions and schema effects

The schema slice of the Generic Resource UI NgRx store holds the GraphQL introspection results:

```typescript
interface SchemaState {
  resourceType: IntrospectionType | null;
  inputType: IntrospectionType | null;
  fieldAnalysis: FieldAnalysis | null;
  loading: boolean;
  error: string | null;
}
```

**Schema actions:**

- `loadSchema` - Trigger schema introspection
- `loadSchemaSuccess` - Schema loaded
- `loadSchemaFailure` - Schema load failed
- `clearSchema` - Reset schema state

**Schema effects:**

- Introspects resource type and input type
- Enriches with nested type schemas
- Analyzes fields for view generation
- Triggers resource loading on success

### NgRx resources state (ResourcesState) and resource actions

The resources slice of the Generic Resource UI NgRx store holds the resource list and detail data:

```typescript
interface ResourcesState {
  resources: Resource[];
  selectedResource: Resource | null;
  selectedResourceName: string | null;
  loading: boolean;
  detailLoading: boolean;
  saving: boolean;
  deleting: boolean;
  error: string | null;
}
```

**Resource actions:**

- `loadResources` - Fetch resource list
- `loadResourcesSuccess` - List loaded
- `loadResourceDetail` - Fetch single resource
- `loadResourceDetailSuccess` - Detail loaded
- `resourcesUpdated` - Real-time subscription update
- `resourceDetailUpdated` - Detail subscription update
- `createResource` / `createResourceSuccess` - Create
- `updateResource` / `updateResourceSuccess` - Update
- `deleteResource` / `deleteResourceSuccess` - Delete
- `applyYaml` - Apply raw YAML

### NgRx UI state (UiState) and UI actions

The UI slice of the Generic Resource UI NgRx store holds UI state such as filters and modals. `modalMode` is typed `'create' | 'edit' | null` and is initially `null`.

```typescript
interface UiState {
  modalOpen: boolean;
  modalMode: 'create' | 'edit' | null;
  editingResourceName: string | null;
  searchTerm: string;
  yamlPanelOpen: boolean;
  deleteConfirmationOpen: boolean;
  // also: deletingResourceName, deletingResourceNamespace,
  // labelSelector, pagination, sort, notification
}
```

`UiState` also contains these fields:

- `deletingResourceName` and `deletingResourceNamespace`: the resource that the delete confirmation applies to
- `labelSelector`
- `pagination`
- `sort`
- `notification`

**UI actions:**

- `openCreateModal` / `openEditModal` / `closeModal` - Modal visibility
- `openDeleteConfirmation` / `closeDeleteConfirmation` - Delete dialog
- `toggleYamlPanel` - YAML panel visibility
- `setSearchFilter` (with a `searchTerm` prop) - Search filter update
- `clearFilters` - Clear filters

### Data flow when loading the resource list view (Luigi context → schema → resources)

In the Generic Resource UI, opening the list view triggers the following NgRx action sequence:

```
1. User navigates to list view
   ↓
2. ContextService receives Luigi context
   ↓
3. contextInitialized action dispatched
   ↓
4. Context effect triggers loadSchema
   ↓
5. Schema introspection completes
   ↓
6. loadSchemaSuccess triggers loadResources
   ↓
7. Resources fetched with subscription
   ↓
8. loadResourcesSuccess updates store
   ↓
9. Component selects resources from store
   ↓
10. Table renders with auto-generated columns
```

### NgRx selectors of the Generic Resource UI store

The Generic Resource UI provides these NgRx selectors for the context, schema, resources and UI state slices:

```typescript
// Context selectors
selectContext;
selectResourceDefinition;
selectIsContextInitialized;
selectNamespaceId;

// Schema selectors
selectFieldAnalysis;
selectSchemaLoading;
selectResourceType;

// Resource selectors
selectResources;
selectSelectedResource;
selectResourcesLoading;
selectDetailLoading;

// UI selectors
selectSearchTerm;
selectYamlPanelOpen;
selectModalOpen;
selectModalMode;
```

## Services architecture of the Generic Resource UI

### Core services of the Generic Resource UI (context, schema, CRUD, field analysis)

| Service                  | Responsibility                                      |
| ------------------------ | --------------------------------------------------- |
| `ContextService`         | Luigi context, config loading, namespace resolution |
| `SchemaService`          | GraphQL schema introspection                        |
| `GenericResourceService` | CRUD operations via GraphQL                         |
| `FieldAnalyzerService`   | Field categorization and analysis                   |

### View generation services of the Generic Resource UI (columns, sections, forms, YAML templates)

| Service                         | Responsibility                    |
| ------------------------------- | --------------------------------- |
| `ReadyStatusDetectorService`    | Detect ready status from resource |
| `ListColumnGeneratorService`    | Generate columns for list view    |
| `DetailSectionGeneratorService` | Generate sections for detail view |
| `FormFieldGeneratorService`     | Generate form fields from schema  |
| `YamlTemplateGeneratorService`  | Generate YAML templates           |

### Integration services of the Generic Resource UI (Luigi, config, Apollo)

| Service              | Responsibility               |
| -------------------- | ---------------------------- |
| `LuigiClientService` | Luigi navigation and dialogs |
| `ConfigService`      | Fallback config loading      |
| `ApolloFactory`      | Apollo client creation       |

## Angular patterns used in the Generic Resource UI

### Standalone components (no NgModules) in the Generic Resource UI

All Generic Resource UI components are standalone components, without NgModules. Example of `ResourceListViewComponent`:

```typescript
@Component({
  selector: 'app-resource-list-view',
  standalone: true,
  imports: [CommonModule, ...],
  template: `...`
})
export class ResourceListViewComponent {}
```

### Signal-based reactivity with Angular signals in the Generic Resource UI

The Generic Resource UI uses Angular signals for reactive state. It converts NgRx store observables to signals and derives computed values:

```typescript
// Convert observable to signal
protected readonly resources = toSignal(
  this.store.select(selectResources)
);

// Computed values
protected readonly filteredResources = computed(() => {
  const all = this.resources() ?? [];
  const term = this.searchTerm();
  return all.filter(r => r.metadata.name.includes(term));
});
```

### OnPush change detection in Generic Resource UI components

All Generic Resource UI components use `ChangeDetectionStrategy.OnPush` for performance:

```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  ...
})
```

### Angular 17 control flow syntax (@if, @for) in Generic Resource UI templates

Generic Resource UI templates use the Angular 17+ control flow syntax (`@if`, `@else`, `@for`):

```html
@if (loading()) {
<fd-busy-indicator [loading]="true"></fd-busy-indicator>
} @else { @for (resource of resources(); track resource.metadata.uid) {
<tr>
  ...
</tr>
} }
```

## File structure of the Generic Resource UI (src/app)

This is the source folder layout of the Generic Resource UI under `src/app/`. `CreateResourcePageComponent` is located in `src/app/pages/create-resource-page/`, not under `components/`. In `models/`, `ResourceDefinition` is defined in `resource.ts`. `utils/` contains only `humanize.ts` and `yaml-utils.ts`.

```
src/app/
├── components/
│   ├── resource-list-view/
│   │   ├── resource-list-view.component.ts
│   │   ├── resource-table/
│   │   └── list-filters/
│   ├── resource-detail-view/
│   │   ├── resource-detail-view.component.ts
│   │   ├── spec-section/
│   │   ├── status-section/
│   │   ├── data-section/
│   │   └── yaml-panel/
│   └── shared/
│       ├── ready-status-badge/
│       ├── value-cell/
│       ├── labels-display/
│       ├── copy-button/
│       ├── nested-object-section/
│       └── monaco-yaml-viewer/
├── pages/
│   └── create-resource-page/
├── models/
│   ├── schema-types.ts
│   ├── field-info.ts
│   ├── list-column.ts
│   ├── detail-section.ts
│   ├── ready-status.ts
│   ├── resource.ts
│   ├── node-context.ts
│   └── dashboard-card.ts
├── services/
│   ├── context/
│   ├── schema/
│   ├── resource/
│   ├── view-generator/
│   └── luigi/
├── state/
│   ├── context/
│   ├── schema/
│   ├── resources/
│   └── ui/
└── utils/
    ├── humanize.ts
    └── yaml-utils.ts
```
