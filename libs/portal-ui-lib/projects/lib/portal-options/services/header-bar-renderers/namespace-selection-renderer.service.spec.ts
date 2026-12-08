import { NamespaceSelectionRendererService } from './namespace-selection-renderer.service';
import { TestBed } from '@angular/core/testing';
import {
  AuthService,
  LuigiCoreService,
  NodeItem,
  PortalConfig,
} from '@openmfp/portal-ui-lib';
import {
  ALL_NAMESPACE,
  ResourceOperationTypeMap,
  ResourceSubscriptionResult,
} from '@platform-mesh/portal-ui-lib/models';
import { ResourceService } from '@platform-mesh/portal-ui-lib/services';
import { Subject, defer, of, throwError } from 'rxjs';
import { MockedObject } from 'vitest';

vi.mock('@ui5/webcomponents/dist/Input.js', () => ({}));
vi.mock('@ui5/webcomponents/dist/Popover.js', () => ({}));

function selectedValue(container: Element): string | null | undefined {
  return container
    .querySelector('[data-testid="namespace-selection-combobox"]')
    ?.getAttribute('data-value');
}

function namespaceOptions(container: Element): (string | undefined)[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('.pm-namespace-menu__option'),
  ).map((option) => option.dataset['value']);
}

function chooseNamespace(container: Element, value: string): void {
  container
    .querySelector<HTMLElement>(
      `.pm-namespace-menu__option[data-value="${value}"]`,
    )!
    .click();
}

describe('NamespaceSelectionRendererService', () => {
  let service: NamespaceSelectionRendererService;
  let mockResourceService: MockedObject<ResourceService>;
  let mockAuthService: MockedObject<AuthService>;
  let mockLuigiCoreService: MockedObject<LuigiCoreService>;
  let searchParams: { namespace?: string };
  let addSearchParamsMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    searchParams = { namespace: undefined };
    addSearchParamsMock = vi.fn((params: { namespace?: string }) => {
      searchParams.namespace = params.namespace;
    });

    const resourceServiceMock = {
      list: vi.fn(),
      resourceChangeSubscription: vi.fn(() => of(undefined)),
    } as unknown as ResourceService;

    const authServiceMock = {
      getToken: vi.fn(),
    };

    const luigiCoreServiceMock = {
      routing: vi.fn(() => ({
        getSearchParams: () => searchParams,
        addSearchParams: addSearchParamsMock,
      })),
      setInGlobalContext: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        NamespaceSelectionRendererService,
        { provide: ResourceService, useValue: resourceServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: LuigiCoreService, useValue: luigiCoreServiceMock },
      ],
    });

    service = TestBed.inject(NamespaceSelectionRendererService);
    mockResourceService = TestBed.inject(
      ResourceService,
    ) as MockedObject<ResourceService>;
    mockAuthService = TestBed.inject(AuthService) as MockedObject<AuthService>;
    mockLuigiCoreService = TestBed.inject(
      LuigiCoreService,
    ) as MockedObject<LuigiCoreService>;
  });

  it('should render the all option first, then the namespaces', () => {
    searchParams.namespace = 'ns2';
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }, { metadata: { name: 'ns2' } }],
      }),
    );

    const renderer = service.create({
      portalContext: { crdGatewayApiUrl: 'https://api.example.com/graphql' },
    } as unknown as PortalConfig);
    const container = document.createElement('div');

    renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Namespaced' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );
    const items = namespaceOptions(container);

    expect(items).toEqual([ALL_NAMESPACE, 'ns1', 'ns2']);
    expect(selectedValue(container)).toBe('ns2');
  });

  it('should return container for cluster-scoped node without namespace update', () => {
    searchParams.namespace = 'ns1';

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    const result = renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Cluster' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );

    expect(result).toBe(container);
    expect(addSearchParamsMock).not.toHaveBeenCalled();
  });

  it('should update namespace through search params when an option is chosen', () => {
    searchParams.namespace = 'ns1';
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }, { metadata: { name: 'ns2' } }],
      }),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Namespaced' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );

    chooseNamespace(container, 'ns2');

    expect(addSearchParamsMock).toHaveBeenCalledWith({ namespace: 'ns2' });
  });

  it('should not update namespace when value is unchanged', () => {
    searchParams.namespace = 'ns1';
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }],
      }),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Namespaced' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );

    addSearchParamsMock.mockClear();

    chooseNamespace(container, 'ns1');

    expect(addSearchParamsMock).not.toHaveBeenCalled();
  });

  it('should select all option by default when namespace is missing', () => {
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }],
      }),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Namespaced' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );
    expect(selectedValue(container)).toBe(ALL_NAMESPACE);
    expect(addSearchParamsMock).toHaveBeenCalledWith({
      namespace: ALL_NAMESPACE,
    });
  });

  it('should select namespace from initial value when it exists in resources', () => {
    const getSearchParamsMock = vi
      .fn()
      .mockReturnValueOnce({ namespace: 'ns1' })
      .mockReturnValue({ namespace: undefined });
    mockLuigiCoreService.routing.mockReturnValue({
      getSearchParams: getSearchParamsMock,
      addSearchParams: addSearchParamsMock,
    });

    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }],
      }),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Namespaced' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );
    expect(selectedValue(container)).toBe('ns1');
  });

  it('should handle namespace list read errors and offer only the all option', () => {
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockImplementation(() => {
      throw new Error('list failed');
    });

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    renderer(
      container,
      [
        {
          node: {
            context: { resourceDefinition: { scope: 'Namespaced' } },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );
    expect(namespaceOptions(container)).toEqual([ALL_NAMESPACE]);
    expect(selectedValue(container)).toBe(ALL_NAMESPACE);
  });

  it('should cache namespace resources across renders', () => {
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }],
      }),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const nodeItems = [
      {
        node: {
          context: { resourceDefinition: { scope: 'Namespaced' } },
        },
      },
    ] as unknown as NodeItem[];

    renderer(document.createElement('div'), nodeItems, () => undefined);
    renderer(document.createElement('div'), nodeItems, () => undefined);

    expect(mockResourceService.list).toHaveBeenCalledTimes(1);
    expect(
      mockResourceService.resourceChangeSubscription,
    ).toHaveBeenCalledTimes(1);
    expect(mockLuigiCoreService.routing).toHaveBeenCalled();
  });

  it('should update options on namespace subscription changes', () => {
    const changes$ = new Subject<ResourceSubscriptionResult | undefined>();
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list.mockReturnValue(
      of({
        resourceVersion: '1',
        items: [{ metadata: { name: 'ns1' } }],
      }),
    );
    mockResourceService.resourceChangeSubscription.mockReturnValue(
      changes$.asObservable(),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    const nodeItems = [
      {
        node: {
          context: { resourceDefinition: { scope: 'Namespaced' } },
        },
      },
    ] as unknown as NodeItem[];

    renderer(container, nodeItems, () => undefined);

    changes$.next({
      type: ResourceOperationTypeMap.ADDED,
      object: { metadata: { name: 'ns2' } },
    });

    const itemsAfterAdd = namespaceOptions(container);
    expect(itemsAfterAdd).toEqual([ALL_NAMESPACE, 'ns1', 'ns2']);

    changes$.next({
      type: ResourceOperationTypeMap.DELETED,
      object: { metadata: { name: 'ns1' } },
    });

    const itemsAfterDelete = namespaceOptions(container);
    expect(itemsAfterDelete).toEqual([ALL_NAMESPACE, 'ns2']);
  });

  it('should retry first namespace list request up to three times', () => {
    mockAuthService.getToken.mockReturnValue('token');
    let attempts = 0;
    mockResourceService.list.mockReturnValue(
      defer(() => {
        attempts += 1;
        if (attempts < 4) {
          return throwError(() => new Error('temporary list failure'));
        }
        return of({
          resourceVersion: '1',
          items: [{ metadata: { name: 'ns1' } }],
        });
      }),
    );

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const container = document.createElement('div');
    const nodeItems = [
      {
        node: {
          context: { resourceDefinition: { scope: 'Namespaced' } },
        },
      },
    ] as unknown as NodeItem[];

    renderer(container, nodeItems, () => undefined);
    const items = namespaceOptions(container);

    expect(attempts).toBe(4);
    expect(items).toEqual([ALL_NAMESPACE, 'ns1']);
  });

  it('should invalidate cache and unsubscribe old updates when kcpPath changes', () => {
    const oldChanges$ = new Subject<ResourceSubscriptionResult | undefined>();
    const newChanges$ = new Subject<ResourceSubscriptionResult | undefined>();
    mockAuthService.getToken.mockReturnValue('token');
    mockResourceService.list
      .mockReturnValueOnce(
        of({
          resourceVersion: '1',
          items: [{ metadata: { name: 'old-ns' } }],
        }),
      )
      .mockReturnValueOnce(
        of({
          resourceVersion: '2',
          items: [{ metadata: { name: 'new-ns' } }],
        }),
      );
    mockResourceService.resourceChangeSubscription
      .mockReturnValueOnce(oldChanges$.asObservable())
      .mockReturnValueOnce(newChanges$.asObservable());

    const renderer = service.create({ portalContext: {} } as PortalConfig);
    const firstContainer = document.createElement('div');
    renderer(
      firstContainer,
      [
        {
          node: {
            context: {
              kcpPath: 'root:orgs:first',
              resourceDefinition: { scope: 'Namespaced' },
            },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );

    const secondContainer = document.createElement('div');
    renderer(
      secondContainer,
      [
        {
          node: {
            context: {
              kcpPath: 'root:orgs:second',
              resourceDefinition: { scope: 'Namespaced' },
            },
          },
        },
      ] as unknown as NodeItem[],
      () => undefined,
    );

    expect(mockResourceService.list).toHaveBeenCalledTimes(2);
    expect(oldChanges$.observed).toBe(false);
    const secondItems = namespaceOptions(secondContainer);
    expect(secondItems).toEqual([ALL_NAMESPACE, 'new-ns']);
  });
});
