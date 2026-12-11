import { ResourceFormModal } from '../resource-form-modal/resource-form-modal.component';
import { InstancePermissionsStore } from '../store/instance-permissions-store.service';
import { SearchListDynamicPage } from './search-list-dynamic-page.component';
import {
  OpenSearchResource,
  OpenSearchResult,
  OpenSearchService,
} from './services/open-search.service';
import { HttpErrorResponse } from '@angular/common/http';
import { CUSTOM_ELEMENTS_SCHEMA, InputSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LuigiClient } from '@luigi-project/client/luigi-element';
import {
  FieldDefinition,
  GenericResource,
  ResourceFieldButtonClickEvent,
} from '@openmfp/ngx';
import { ModalResult, Resource } from '@platform-mesh/portal-ui-lib/models';
import {
  ErrorHandlerService,
  ResourceNodeContext,
  ResourceService,
} from '@platform-mesh/portal-ui-lib/services';
import { Subject, of, throwError } from 'rxjs';
import { MockedFunction, MockedObject } from 'vitest';
import { mock } from 'vitest-mock-extended';

describe('SearchListDynamicPage', () => {
  let component: SearchListDynamicPage;
  let fixture: ComponentFixture<SearchListDynamicPage>;
  let mockResourceService: MockedObject<ResourceService>;
  let mockOpenSearchService: {
    listResources: MockedFunction<OpenSearchService['listResources']>;
    getEffectiveFields: MockedFunction<OpenSearchService['getEffectiveFields']>;
  };
  let mockErrorHandlerService: MockedObject<ErrorHandlerService>;
  let mockInstancePermissionsStore: MockedObject<InstancePermissionsStore>;
  let listSubject: Subject<OpenSearchResult>;

  const buildContext = (overrides: Record<string, unknown> = {}) =>
    (() => ({
      resourceDefinition: {
        entityCollection: 'clusters',
        entity: 'Cluster',
        apiGroup: 'core_k8s_io',
        version: 'v1alpha1',
        ui: {
          listView: { fields: [] },
          detailView: { fields: [] },
        },
        ...((overrides['resourceDefinition'] as object | undefined) ?? {}),
      },
      portalContext: {},
      ...overrides,
    })) as unknown as () => ResourceNodeContext;

  const buildLuigiClient = (
    nodeParams: Record<string, string | undefined> = {},
  ) => {
    const navigate = vi.fn();
    return {
      _navigate: navigate,
      linkManager: () => ({ navigate }),
      uxManager: () => ({ showAlert: vi.fn() }),
      getActiveFeatureToggles: () => [],
      getNodeParams: vi.fn().mockReturnValue(nodeParams),
      addNodeParams: vi.fn(),
    };
  };

  const createComponent = (
    contextOverrides: Record<string, unknown> = {},
    luigiClient: object = buildLuigiClient(),
  ): ComponentFixture<SearchListDynamicPage> => {
    const f = TestBed.createComponent(SearchListDynamicPage);
    f.componentRef.setInput('context', buildContext(contextOverrides)());
    f.componentRef.setInput('LuigiClient', luigiClient);
    f.detectChanges();
    return f;
  };

  beforeEach(() => {
    mockResourceService = mock<ResourceService>();
    mockErrorHandlerService = mock<ErrorHandlerService>();
    mockInstancePermissionsStore = mock<InstancePermissionsStore>();
    mockInstancePermissionsStore.permissions.mockReturnValue({});

    listSubject = new Subject<OpenSearchResult>();
    mockOpenSearchService = {
      listResources: vi.fn().mockReturnValue(listSubject.asObservable()),
      getEffectiveFields: vi
        .fn()
        .mockImplementation(
          (_ctx: unknown, _resource: unknown, candidates: string[]) =>
            of(candidates),
        ),
    };

    TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: ResourceService, useValue: mockResourceService },
        { provide: OpenSearchService, useValue: mockOpenSearchService },
        { provide: ErrorHandlerService, useValue: mockErrorHandlerService },
        {
          provide: InstancePermissionsStore,
          useValue: mockInstancePermissionsStore,
        },
      ],
    }).overrideComponent(SearchListDynamicPage, {
      set: {
        template: '<ui5-input class="search-input" />',
        imports: [],
        providers: [],
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
      },
    });

    fixture = createComponent();
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
    history.replaceState(null, '', '/');
  });

  it('should create and call list on init', () => {
    expect(component).toBeTruthy();
    expect(mockOpenSearchService.listResources).toHaveBeenCalledWith(
      expect.objectContaining({ resourceDefinition: expect.any(Object) }),
      expect.objectContaining({
        q: '*',
        resource: 'clusters',
        limit: 20,
        page: 1,
      }),
    );
  });

  describe('search input sizing', () => {
    beforeEach(() => {
      document.documentElement.style.fontSize = '16px';
    });

    afterEach(() => {
      document.documentElement.style.removeProperty('font-size');
    });

    it('uses a default width of 25rem', () => {
      const input = fixture.nativeElement.querySelector('.search-input');

      expect(getComputedStyle(input).width).toBe('400px');
    });

    it('limits the width to its container with a minimum of 2rem', () => {
      const input = fixture.nativeElement.querySelector('.search-input');
      const styles = getComputedStyle(input);

      expect(styles.maxWidth).toBe('100%');
      expect(styles.minWidth).toBe('32px');
    });
  });

  describe('resourceTitleDefinition', () => {
    it('falls back to entityCollection when resourceTitle.label is missing', () => {
      expect(component.resourceTitleDefinition()).toBe('clusters');
    });

    it('uses resourceDefinition.ui.listView.resourceTitle.label when set', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: { listView: { resourceTitle: { label: 'Custom title' } } },
        },
      });
      expect(f.componentInstance.resourceTitleDefinition()).toBe(
        'Custom title',
      );
    });
  });

  describe('resourceDescriptionDefinition', () => {
    it('returns custom label when resourceDescription.label is set', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: { resourceDescription: { label: 'My description' } },
          },
        },
      });
      expect(f.componentInstance.resourceDescriptionDefinition()).toBe(
        'My description',
      );
    });

    it('returns fallback sentence when resourceDescription.label is missing', () => {
      expect(component.resourceDescriptionDefinition()).toBe(
        'This page displays the created clusters in your environment',
      );
    });
  });

  describe('actions', () => {
    it('returns empty array when no actions are defined', () => {
      expect(component.actions()).toEqual([]);
    });

    it('returns actions from listView when defined', () => {
      const action = {
        property: 'spec.url',
        label: 'Open',
        uiSettings: { buttonSettings: { action: 'navigate' } },
      };
      const f = createComponent({
        resourceDefinition: {
          ui: { listView: { actions: [action] } },
        },
      });
      expect(f.componentInstance.actions()).toEqual([action]);
    });
  });

  describe('hasUiCreateViewFields', () => {
    it('returns false when createView fields are absent', () => {
      expect(component.hasUiCreateViewFields()).toBe(false);
    });

    it('returns true when createView fields are present', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: { createView: { fields: [{ property: 'metadata.name' }] } },
        },
      });
      expect(f.componentInstance.hasUiCreateViewFields()).toBe(true);
    });
  });

  describe('createFields', () => {
    it('returns empty array when createView fields are absent', () => {
      expect(component.createFields()).toEqual([]);
    });

    it('returns the createView fields when present', () => {
      const fields = [{ property: 'metadata.name', label: 'Name' }];
      const f = createComponent({
        resourceDefinition: {
          ui: { createView: { fields } },
        },
      });
      expect(f.componentInstance.createFields()).toEqual(fields);
    });
  });

  describe('columns', () => {
    it('returns ui.listView.fields when no readyCondition', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: { listView: { fields: [{ property: 'metadata.name' }] } },
        },
      });
      expect(f.componentInstance.columns()).toEqual([
        { property: 'metadata.name' },
      ]);
    });

    it('prepends readyCondition as alert column when defined', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: { listView: { fields: [{ property: 'metadata.name' }] } },
          readyCondition: { property: 'status.ready' },
        },
      });
      const cols = f.componentInstance.columns();
      expect(cols[0]).toEqual(
        expect.objectContaining({
          property: 'status.ready',
          columnSettings: expect.objectContaining({ width: '30px' }),
          uiSettings: expect.objectContaining({
            displayAs: 'alert',
          }),
        }),
      );
      expect(cols[1]).toEqual({ property: 'metadata.name' });
    });

    it('defaults to empty array when listView.fields is absent', () => {
      const f = createComponent({
        resourceDefinition: { ui: {} },
      });
      expect(f.componentInstance.columns()).toEqual([]);
    });
  });

  describe('canDo', () => {
    it('returns true when action is undefined', () => {
      expect(component.canDo(undefined)).toBe(true);
    });

    it('returns true when portalPermissions allows the action', () => {
      const f = createComponent({
        portalPermissions: { clusters: ['create'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      expect(f.componentInstance.canDo('create')).toBe(true);
    });

    it('returns false when portalPermissions denies the action', () => {
      const f = createComponent({
        portalPermissions: { clusters: ['get'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      expect(f.componentInstance.canDo('create')).toBe(false);
    });

    it('returns true when portalPermissions is undefined', () => {
      const f = createComponent({
        portalPermissions: undefined,
        resourceDefinition: { permissionsDefinition: { resource: 'clusters' } },
      });
      expect(f.componentInstance.canDo('create')).toBe(true);
    });
  });

  describe('canCreate', () => {
    it('returns true when portalPermissions allows create', () => {
      const f = createComponent({
        portalPermissions: { clusters: ['create'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      expect(f.componentInstance.canCreate()).toBe(true);
    });

    it('returns false when portalPermissions denies create', () => {
      const f = createComponent({
        portalPermissions: { clusters: ['get'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      expect(f.componentInstance.canCreate()).toBe(false);
    });
  });

  describe('list', () => {
    it('sets resources from result.results', () => {
      listSubject.next({
        results: [
          { id: 'r1', metadata: { name: 'r1' } },
          { id: 'r2', metadata: { name: 'r2' } },
        ] as unknown as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      listSubject.complete();
      expect(component.resources().map((r) => r.id)).toEqual(['r1', 'r2']);
    });

    it('defaults to empty array when result.results is undefined', () => {
      listSubject.next({
        results: undefined as unknown as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      listSubject.complete();
      expect(component.resources()).toEqual([]);
    });

    it('sets hasMore=true when nextCursor is present', () => {
      listSubject.next({
        results: [{ id: 'a' }] as OpenSearchResource[],
        nextCursor: 'cursor1',
        source: 'os',
      });
      listSubject.complete();
      expect(component.hasMore()).toBe(true);
    });

    it('sets hasMore=false when nextCursor is empty', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      expect(component.hasMore()).toBe(false);
    });

    it('sets totalItemsCount from result.totalCount', () => {
      listSubject.next({
        results: [],
        nextCursor: '',
        source: 'os',
        totalCount: 42,
      });
      listSubject.complete();
      expect(component.totalItemsCount()).toBe(42);
    });

    it('sets totalItemsCount to undefined when totalCount is absent', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      expect(component.totalItemsCount()).toBeUndefined();
    });

    it('replaces resources on each page load (no append)', () => {
      listSubject.next({
        results: [{ id: 'r1' }] as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      listSubject.complete();

      listSubject = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      component.onPageChange(2);
      listSubject.next({
        results: [{ id: 'r2' }, { id: 'r3' }] as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      listSubject.complete();

      expect(component.resources().map((r) => r.id)).toEqual(['r2', 'r3']);
    });

    it('cancels in-flight request when a new list() supersedes it', () => {
      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.list();
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore + 1,
      );
    });

    it('logs a failed list without alerting', () => {
      const consoleSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const error = new Error('boom');
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();

      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => error),
      );
      component.list();

      expect(consoleSpy).toHaveBeenCalledWith(error);
      expect(mockErrorHandlerService.handleError).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('clears the error when listing again', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => new Error('boom')),
      );
      component.list();
      expect(component.error()).not.toBeNull();

      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      component.list();

      expect(component.error()).toBeNull();
    });

    it('does not call listResources when canDo("list") returns false', () => {
      const f = createComponent({
        portalPermissions: { clusters: ['get'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      f.componentInstance.list();
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore,
      );
    });

    it('sets error with status 403 when canDo("list") returns false', () => {
      const f = createComponent({
        portalPermissions: { clusters: ['get'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      f.componentInstance.list();
      expect(f.componentInstance.error()).toEqual({
        status: 403,
        title: 'Permission denied',
      });
    });

    it('sets error with API response fields on request failure', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();

      const apiError = {
        status: 500,
        title: 'Server Error',
        detail: 'Something broke',
      };
      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => apiError),
      );
      component.list();

      expect(component.error()).toEqual({
        status: 500,
        title: 'Server Error',
        message: 'Something broke',
        withRetryButton: true,
      });
    });

    it('uses the detail of the response body for an HTTP error', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      mockOpenSearchService.listResources.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              url: 'http://search/api',
              error: { detail: 'The search query is invalid.' },
            }),
        ),
      );

      component.list();

      expect(component.error()?.status).toBe(400);
      expect(component.error()?.message).toBe('The search query is invalid.');
    });

    it('does not show the technical message of an HTTP error without a detail', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      mockOpenSearchService.listResources.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({ status: 500, url: 'http://search/api' }),
        ),
      );

      component.list();

      expect(component.error()?.status).toBe(500);
      expect(component.error()?.message).toBeUndefined();
    });

    it('falls back to error.message when detail is absent', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();

      const apiError = { status: 404, message: 'Not found' };
      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => apiError),
      );
      component.list();

      expect(component.error()).toEqual(
        expect.objectContaining({ message: 'Not found', status: 404 }),
      );
    });

    it('falls back to status 400 when error.status is absent', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();

      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => ({ message: 'oops' })),
      );
      component.list();

      expect(component.error()?.status).toBe(400);
    });

    it('error is null on initial component creation', () => {
      expect(component.error()).toBeNull();
    });

    it('calls listResources with correct context and request params', () => {
      // Reset state and call list() fresh so we control what the call contains
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      component.currentPage.set(1);
      component.list();

      const call = mockOpenSearchService.listResources.mock.calls[0]!;
      expect(call[0]).toEqual(
        expect.objectContaining({ resourceDefinition: expect.any(Object) }),
      );
      expect(call[1]).toEqual(
        expect.objectContaining({
          q: '*',
          resource: 'clusters',
          limit: 20,
          page: 1,
        }),
      );
    });
  });

  describe('list() out-of-range page fallback', () => {
    const setupSubject = () => {
      listSubject = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
    };

    it('resets to last page and re-fetches when page > 1 returns empty with totalCount', () => {
      setupSubject();
      component.currentPage.set(5);
      component.paginationLimit.set(20);
      component.list();

      // First response: page 5, empty results, totalCount = 42 → lastPage = ceil(42/20) = 3
      const firstSubject = listSubject;
      setupSubject();
      firstSubject.next({
        results: [],
        nextCursor: '',
        source: 'os',
        totalCount: 42,
      });
      firstSubject.complete();

      expect(component.currentPage()).toBe(3);
      expect(mockOpenSearchService.listResources.mock.calls.at(-1)![1]).toEqual(
        expect.objectContaining({ page: 3 }),
      );
    });

    it('calculates lastPage correctly for different limit/total combinations', () => {
      setupSubject();
      component.currentPage.set(10);
      component.paginationLimit.set(10);
      component.list();

      // totalCount=25, limit=10 → lastPage = ceil(25/10) = 3
      const firstSubject = listSubject;
      setupSubject();
      firstSubject.next({
        results: [],
        nextCursor: '',
        source: 'os',
        totalCount: 25,
      });
      firstSubject.complete();

      expect(component.currentPage()).toBe(3);
    });

    it('clamps to page 1 when totalCount is 0', () => {
      setupSubject();
      component.currentPage.set(3);
      component.paginationLimit.set(20);
      component.list();

      const firstSubject = listSubject;
      setupSubject();
      firstSubject.next({
        results: [],
        nextCursor: '',
        source: 'os',
        totalCount: 0,
      });
      firstSubject.complete();

      expect(component.currentPage()).toBe(1);
    });

    it('does not redirect when page is 1 and results are empty (legitimate no-results)', () => {
      setupSubject();
      component.currentPage.set(1);
      component.list();

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      listSubject.next({
        results: [],
        nextCursor: '',
        source: 'os',
        totalCount: 0,
      });
      listSubject.complete();

      expect(component.currentPage()).toBe(1);
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore,
      );
      expect(component.resources()).toEqual([]);
    });

    it('does not redirect when results are non-empty on page > 1', () => {
      setupSubject();
      component.currentPage.set(3);
      component.list();

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      listSubject.next({
        results: [
          { id: 'r1', metadata: { name: 'r1' } },
        ] as unknown as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
        totalCount: 60,
      });
      listSubject.complete();

      expect(component.currentPage()).toBe(3);
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore,
      );
      expect(component.resources()).toHaveLength(1);
    });

    it('does not redirect when totalCount is absent (API did not return a count)', () => {
      setupSubject();
      component.currentPage.set(5);
      component.list();

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();

      expect(component.currentPage()).toBe(5);
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore,
      );
    });

    it('sets totalItemsCount from the out-of-range response before redirecting', () => {
      setupSubject();
      component.currentPage.set(99);
      component.list();

      const firstSubject = listSubject;
      setupSubject();
      firstSubject.next({
        results: [],
        nextCursor: '',
        source: 'os',
        totalCount: 15,
      });
      firstSubject.complete();

      // totalCount was applied even though results were empty
      expect(component.totalItemsCount()).toBe(15);
    });
  });

  describe('onLimitChange', () => {
    it('updates paginationLimit, resets to page 1, and re-fetches', () => {
      component.currentPage.set(4);
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      listSubject = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.onLimitChange(50);

      expect(component.paginationLimit()).toBe(50);
      expect(component.currentPage()).toBe(1);
      fixture.detectChanges();
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore + 1,
      );
    });
  });

  describe('onPageChange', () => {
    it('updates currentPage and re-fetches', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      listSubject = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.onPageChange(3);

      expect(component.currentPage()).toBe(3);
      fixture.detectChanges();
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore + 1,
      );
    });

    it('sends the updated page in the request argument', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      listSubject = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      component.onPageChange(5);

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1]).toEqual(expect.objectContaining({ page: 5 }));
    });
  });

  describe('openCreateModal', () => {
    it('does not throw when createModal viewChild is absent', () => {
      expect(() => {
        component.openCreateModal();
      }).not.toThrow();
    });
  });

  describe('onCreateSubmit', () => {
    it('calls resourceService.create, closes modal, and refreshes list on success', () => {
      const resource = { id: 'r1', metadata: { name: 'r1' } } as Resource;
      mockResourceService.create.mockReturnValue(
        of(resource) as unknown as ReturnType<ResourceService['create']>,
      );

      const closeSpy = vi.fn();
      component['createModal'] = signal({
        close: closeSpy,
      } as unknown as ResourceFormModal);

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.onCreateSubmit(resource);

      expect(mockResourceService.create).toHaveBeenCalledWith(
        resource,
        component.resourceDefinition(),
        component.context(),
      );
      expect(closeSpy).toHaveBeenCalled();
      expect(
        mockOpenSearchService.listResources.mock.calls.length,
      ).toBeGreaterThan(callsBefore);
    });

    it('passes a create error to the error handler', () => {
      const error = new Error('create failed');
      mockResourceService.create.mockReturnValue(throwError(() => error));

      component.onCreateSubmit({ id: 'r1', metadata: { name: 'r1' } });

      expect(mockErrorHandlerService.handleError).toHaveBeenCalledWith(error);
    });

    it('does nothing when resourceDefinition is undefined', () => {
      const f = createComponent({ resourceDefinition: undefined });
      const resource = { id: 'r1', metadata: { name: 'r1' } } as Resource;

      f.componentInstance.onCreateSubmit(resource);

      expect(mockResourceService.create).not.toHaveBeenCalled();
    });
  });

  describe('navigateToResource', () => {
    it('does nothing when detailView is not configured', () => {
      const lc = buildLuigiClient();
      const f = createComponent(
        { resourceDefinition: { ui: { listView: { fields: [] } } } },
        lc,
      );
      f.componentInstance.navigateToResource({
        metadata: { name: 'r1' },
      });
      expect(lc._navigate).not.toHaveBeenCalled();
    });

    it('navigates using metadata.name when detailView exists', () => {
      const lc = buildLuigiClient();
      component.LuigiClient = (() => lc) as unknown as InputSignal<LuigiClient>;

      component.navigateToResource({
        id: 'r1',
        metadata: { name: 'cluster-1' },
      });

      expect(lc._navigate).toHaveBeenCalledWith('cluster-1');
    });

    it('navigates using listView.resourceURL, resolving resource and context placeholders', () => {
      const lc = buildLuigiClient();
      const f = createComponent(
        {
          resourceDefinition: {
            ui: {
              listView: {
                resourceURL:
                  '/workspaces/{resource.accountName}/components/{resource.metadata.name}',
              },
            },
          },
        },
        lc,
      );

      f.componentInstance.navigateToResource({
        accountName: 'alert-notification-service',
        metadata: { name: 'alert-notification-service' },
      });

      expect(lc._navigate).toHaveBeenCalledWith(
        '/workspaces/alert-notification-service/components/alert-notification-service',
      );
    });

    it('resolves both {context.*} and {resource.*} in resourceURL', () => {
      const lc = buildLuigiClient();
      const f = createComponent(
        {
          organization: 'sap',
          resourceDefinition: {
            ui: {
              listView: {
                resourceURL:
                  '/workspaces/{context.organization}/components/{resource.metadata.name}',
              },
            },
          },
        },
        lc,
      );

      f.componentInstance.navigateToResource({
        metadata: { name: 'comp1' },
      });

      expect(lc._navigate).toHaveBeenCalledWith(
        '/workspaces/sap/components/comp1',
      );
    });

    it('navigates via resourceURL even when detailView is not configured', () => {
      const lc = buildLuigiClient();
      const f = createComponent(
        {
          resourceDefinition: {
            ui: {
              listView: { resourceURL: '/workspaces/{resource.metadata.name}' },
            },
          },
        },
        lc,
      );

      f.componentInstance.navigateToResource({
        metadata: { name: 'r1' },
      });

      expect(lc._navigate).toHaveBeenCalledWith('/workspaces/r1');
    });

    it('alerts and throws when resource.metadata.name is missing', () => {
      const showAlert = vi.fn();
      component.LuigiClient = (() => ({
        uxManager: () => ({ showAlert }),
        linkManager: () => ({ navigate: vi.fn() }),
      })) as unknown as InputSignal<LuigiClient>;

      expect(() => {
        component.navigateToResource({ metadata: {} } as Partial<Resource>);
      }).toThrow('Resource name is not defined');
      expect(showAlert).toHaveBeenCalledWith({
        text: 'Resource name is not defined',
        type: 'error',
      });
    });

    it('alerts and throws when resourceDefinition is undefined', () => {
      const showAlert = vi.fn();
      const lc = buildLuigiClient();
      lc.uxManager = () => ({ showAlert });

      const f = createComponent({ resourceDefinition: undefined }, lc);

      expect(() => {
        f.componentInstance.navigateToResource({ metadata: { name: 'r1' } });
      }).toThrow('Resource definition is not defined');
      expect(showAlert).toHaveBeenCalledWith({
        text: 'Resource definition is not defined',
        type: 'error',
      });
    });
  });

  describe('genericActionHandler', () => {
    it('calls linkManager navigate when action is navigate', () => {
      const navigateSpy = vi.fn();
      component.LuigiClient = (() => ({
        linkManager: () => ({ navigate: navigateSpy }),
        uxManager: () => ({ showAlert: vi.fn() }),
      })) as unknown as InputSignal<LuigiClient>;

      const field = {
        value: '/clusters/cluster-1',
        uiSettings: { buttonSettings: { action: 'navigate' } },
      } as FieldDefinition;
      const resource = {
        id: 'r1',
        metadata: { name: 'r1' },
      } as GenericResource;

      component.genericActionHandler({
        field,
        resource,
      } as ResourceFieldButtonClickEvent<GenericResource>);

      expect(navigateSpy).toHaveBeenCalledWith('/clusters/cluster-1');
    });

    it('does not throw for a valid action event with no resource', () => {
      const navigateSpy = vi.fn();
      component.LuigiClient = (() => ({
        linkManager: () => ({ navigate: navigateSpy }),
      })) as unknown as InputSignal<LuigiClient>;

      const field = {
        value: '/some/path',
        uiSettings: { buttonSettings: { action: 'navigate' } },
      } as FieldDefinition;

      expect(() => {
        component.genericActionHandler({
          field,
          resource: undefined,
        } as ResourceFieldButtonClickEvent<GenericResource>);
      }).not.toThrow();
    });
  });

  describe('genericActionHandler modal callback branches (via handleModalResult)', () => {
    it('navigate action calls navigateToResource', () => {
      const navigateSpy = vi.fn();
      component.LuigiClient = (() => ({
        linkManager: () => ({ navigate: navigateSpy }),
        uxManager: () => ({ showAlert: vi.fn() }),
      })) as unknown as InputSignal<LuigiClient>;

      component.handleModalResult({
        data: { action: 'navigate', resource: { metadata: { name: 'r1' } } },
      } as ModalResult);

      expect(navigateSpy).toHaveBeenCalledWith('r1');
    });

    it('no result data does nothing', () => {
      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.handleModalResult(undefined);
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore,
      );
    });

    it('create action calls resourceService.create', () => {
      mockResourceService.create.mockReturnValue(
        of({}) as ReturnType<ResourceService['create']>,
      );
      component.handleModalResult({
        data: { action: 'create', resource: { metadata: { name: 'new-r' } } },
      } as ModalResult);
      expect(mockResourceService.create).toHaveBeenCalled();
    });

    it('loadTableData action calls list()', () => {
      listSubject.next({ results: [], nextCursor: '', source: 'os' });
      listSubject.complete();
      listSubject = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.handleModalResult({
        data: { action: 'loadTableData' },
      } as ModalResult);
      expect(
        mockOpenSearchService.listResources.mock.calls.length,
      ).toBeGreaterThan(callsBefore);
    });

    it('unknown action does not throw', () => {
      expect(() => {
        component.handleModalResult({
          data: { action: 'unknown' },
        } as unknown as ModalResult);
      }).not.toThrow();
    });
  });

  describe('instance permissions sync effect', () => {
    it('calls instancePermissionsStore.sync when resources and entityActions are present', () => {
      const f = createComponent({
        resourceDefinition: {
          entityCollection: 'clusters',
          ui: { listView: { fields: [] }, detailView: { fields: [] } },
          permissionsDefinition: {
            resource: 'clusters',
            entityActions: ['get', 'delete'],
          },
        },
      });

      f.componentInstance.resources.set([
        { id: 'r1', metadata: { name: 'r1' } },
      ]);
      TestBed.flushEffects();

      expect(mockInstancePermissionsStore.sync).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ entityActions: ['get', 'delete'] }),
        [expect.objectContaining({ name: 'r1' })],
      );
    });
  });

  describe('tableResources', () => {
    it('maps resources with generated id', () => {
      listSubject.next({
        results: [
          { id: 'x', metadata: { name: 'foo' } },
        ] as unknown as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      listSubject.complete();

      const rows = component.tableResources();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveProperty('id');
      expect(rows[0]).toHaveProperty('metadata', { name: 'foo' });
    });

    it('returns empty array when resources is empty', () => {
      expect(component.tableResources()).toEqual([]);
    });

    it('falls back to metadata.name when resourceDefinition is absent', () => {
      const f = createComponent({ resourceDefinition: undefined });
      f.componentInstance.resources.set([
        { id: '', metadata: { name: 'fallback-name' } },
      ]);
      const rows = f.componentInstance.tableResources();
      expect(rows[0].id).toBe('fallback-name');
    });
  });

  describe('searchFilters computed', () => {
    it('returns undefined when no filters are defined', () => {
      expect(component.searchFilters()).toBeUndefined();
    });

    it('returns array of FieldFilterDefinition when listView.filters is set', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'Active', property: 'status', value: 'active' },
                { label: 'Inactive', property: 'status', value: 'inactive' },
              ],
            },
          },
        },
      });
      const filters = f.componentInstance.searchFilters();
      expect(filters).toHaveLength(2);
      expect(filters![0]).toEqual({
        label: 'Active',
        property: 'status',
        value: 'active',
      });
      expect(filters![1]).toEqual({
        label: 'Inactive',
        property: 'status',
        value: 'inactive',
      });
    });

    it('resolves {context.xxx} placeholders from context', () => {
      const f = createComponent({
        namespace: 'my-ns',
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                {
                  label: 'NS filter',
                  property: 'metadata.namespace',
                  value: '{context.namespace}',
                },
              ],
            },
          },
        },
      });
      const filters = f.componentInstance.searchFilters();
      expect(filters![0].value).toBe('my-ns');
    });
  });

  describe('hasFilters computed', () => {
    it('returns false when no filters defined', () => {
      expect(component.hasFilters()).toBe(false);
    });

    it('returns true when filters are present', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [{ label: 'A', property: 'p', value: 'v' }],
            },
          },
        },
      });
      expect(f.componentInstance.hasFilters()).toBe(true);
    });
  });

  describe('selectedSearchFilter linkedSignal', () => {
    it('is undefined when no filters are defined', () => {
      expect(component.selectedSearchFilter()).toBeUndefined();
    });

    it('picks the first filter by default', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'First', property: 'p', value: 'v1' },
                { label: 'Second', property: 'p', value: 'v2' },
              ],
            },
          },
        },
      });
      expect(f.componentInstance.selectedSearchFilter()).toEqual(
        expect.objectContaining({ label: 'First', value: 'v1' }),
      );
    });

    it('picks the filter marked default: true', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'First', property: 'p', value: 'v1' },
                { label: 'Default', property: 'p', value: 'v2', default: true },
              ],
            },
          },
        },
      });
      expect(f.componentInstance.selectedSearchFilter()).toEqual(
        expect.objectContaining({
          label: 'Default',
          value: 'v2',
          default: true,
        }),
      );
    });
  });

  describe('filterTabs computed', () => {
    it('returns empty array when no filters defined', () => {
      expect(component.filterTabs()).toEqual([]);
    });

    it('returns tabs with text = label when no count yet', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'All', property: 'p', value: '*' },
                { label: 'Active', property: 'status', value: 'active' },
              ],
            },
          },
        },
      });
      // Before filter counts resolve, mock loadFilterCounts to return counts
      const tabs = f.componentInstance.filterTabs();
      expect(tabs[0].text).toBe('All');
      expect(tabs[1].text).toBe('Active');
    });

    it('first tab is selected by default', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'All', property: 'p', value: '*' },
                { label: 'Active', property: 'status', value: 'active' },
              ],
            },
          },
        },
      });
      const tabs = f.componentInstance.filterTabs();
      expect(tabs[0].selected).toBe(true);
      expect(tabs[1].selected).toBe(false);
    });

    it('shows label (count) after filterCounts are populated via loadFilterCounts', () => {
      // Use of() so forkJoin resolves immediately with totalCount
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 7 }),
      );

      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [{ label: 'All', property: 'p', value: '*' }],
            },
          },
        },
      });

      const tabs = f.componentInstance.filterTabs();
      expect(tabs[0].text).toBe('All (7)');
      expect(tabs[0].key).toBe('All=p=*');
    });
  });

  describe('onFilterTabSelect', () => {
    let filterFixture: ComponentFixture<SearchListDynamicPage>;

    beforeEach(() => {
      // Each listResources call returns a new observable so both list() and loadFilterCounts() work
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 3 }),
      );

      filterFixture = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'All', property: 'p', value: '*' },
                { label: 'Active', property: 'status', value: 'active' },
                { label: 'Inactive', property: 'status', value: 'inactive' },
              ],
            },
          },
        },
      });
    });

    it('sets selectedSearchFilter to the filter at given index', () => {
      filterFixture.componentInstance['onFilterTabSelect'](1);
      expect(filterFixture.componentInstance.selectedSearchFilter()).toEqual(
        expect.objectContaining({ label: 'Active', value: 'active' }),
      );
    });

    it('resets currentPage to 1', () => {
      filterFixture.componentInstance.currentPage.set(3);
      filterFixture.componentInstance['onFilterTabSelect'](2);
      expect(filterFixture.componentInstance.currentPage()).toBe(1);
    });

    it('calls listResources after selecting a filter', () => {
      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      filterFixture.componentInstance['onFilterTabSelect'](1);
      expect(
        mockOpenSearchService.listResources.mock.calls.length,
      ).toBeGreaterThan(callsBefore);
    });

    it('resets appliedSort to null and sends no sort in the request after a tab switch', () => {
      // Set up with a sortable field
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              showSortSettings: true,
              filters: [
                { label: 'All' },
                { label: 'Active', property: 'status', value: 'active' },
              ],
              fields: [
                {
                  property: 'metadata.name',
                  columnSettings: { sortable: true },
                },
              ],
            },
          },
        },
      });
      f.componentInstance.appliedSort.set({
        property: 'metadata.name',
        ascending: false,
      });

      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );

      f.componentInstance['onFilterTabSelect'](1);

      expect(f.componentInstance.appliedSort()).toBeNull();
      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].sort).toBeUndefined();
    });

    it('recovers a failed tab by switching tabs, returning and retrying', () => {
      const page = filterFixture.componentInstance;
      let response = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockImplementation(() =>
        response.asObservable(),
      );
      vi.spyOn(console, 'error').mockImplementation(() => undefined);

      page['onFilterTabSelect'](1);
      response.error(new HttpErrorResponse({ status: 500 }));
      expect(page.error()?.status).toBe(500);
      expect(page.loading()).toBe(false);

      response = new Subject<OpenSearchResult>();
      page['onFilterTabSelect'](2);
      expect(mockOpenSearchService.listResources).toHaveBeenLastCalledWith(
        page.context(),
        expect.objectContaining({ filters: { status: 'inactive' } }),
      );
      expect(page.error()).toBeNull();
      expect(page.loading()).toBe(true);
      response.next({
        results: [{ id: 'inactive' }] as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      response.complete();
      expect(page.resources()).toEqual([{ id: 'inactive' }]);
      expect(page.loading()).toBe(false);

      response = new Subject<OpenSearchResult>();
      page['onFilterTabSelect'](1);
      response.error(new HttpErrorResponse({ status: 500 }));
      response = new Subject<OpenSearchResult>();
      page.list();
      expect(mockOpenSearchService.listResources).toHaveBeenLastCalledWith(
        page.context(),
        expect.objectContaining({ filters: { status: 'active' } }),
      );
      response.next({
        results: [{ id: 'active' }] as OpenSearchResource[],
        nextCursor: '',
        source: 'os',
      });
      response.complete();
      expect(page.error()).toBeNull();
      expect(page.resources()).toEqual([{ id: 'active' }]);
      expect(page.loading()).toBe(false);

      const calls = mockOpenSearchService.listResources.mock.calls.length;
      filterFixture.detectChanges();
      expect(mockOpenSearchService.listResources).toHaveBeenCalledTimes(calls);
    });
  });

  describe('context recovery', () => {
    const filteredContext = {
      resourceDefinition: {
        permissionsDefinition: { resource: 'clusters' },
        ui: { listView: { filters: [{ label: 'All' }] } },
      },
    };
    const result = {
      results: [{ id: 'healthy' }] as OpenSearchResource[],
      nextCursor: '',
      source: 'os',
      totalCount: 7,
    };

    it('automatically loads a healthy context after initialization failed', () => {
      const response = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockImplementation((context) =>
        context.portalContext.openSearchApiUrl
          ? response.asObservable()
          : throwError(() => new Error('Search API URL is missing')),
      );
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const pageFixture = createComponent();
      const page = pageFixture.componentInstance;
      expect(page.error()?.message).toBe('Search API URL is missing');
      expect(page.loading()).toBe(false);

      const healthyContext = buildContext({
        portalContext: { openSearchApiUrl: '/api/search' },
      })();
      pageFixture.componentRef.setInput('context', healthyContext);
      pageFixture.detectChanges();
      expect(mockOpenSearchService.listResources).toHaveBeenLastCalledWith(
        healthyContext,
        expect.objectContaining({ resource: 'clusters' }),
      );
      expect(page.error()).toBeNull();
      expect(page.loading()).toBe(true);
      response.next(result);
      response.complete();
      expect(page.resources()).toEqual(result.results);
      expect(page.loading()).toBe(false);

      const calls = mockOpenSearchService.listResources.mock.calls.length;
      pageFixture.detectChanges();
      expect(mockOpenSearchService.listResources).toHaveBeenCalledTimes(calls);
    });

    it('cancels pending reads and clears state when the next context is denied', () => {
      let tableResponse = new Subject<OpenSearchResult>();
      let countResponse = new Subject<OpenSearchResult>();
      mockOpenSearchService.listResources.mockImplementation(
        (_context, request) =>
          request.limit === 1
            ? countResponse.asObservable()
            : tableResponse.asObservable(),
      );
      const pageFixture = createComponent(filteredContext);
      const page = pageFixture.componentInstance;
      tableResponse.next({ ...result, nextCursor: 'next' });
      countResponse.next(result);
      countResponse.complete();
      expect(page.filterTabs()[0].text).toBe('All (7)');

      tableResponse = new Subject<OpenSearchResult>();
      countResponse = new Subject<OpenSearchResult>();
      pageFixture.componentRef.setInput(
        'context',
        buildContext(filteredContext)(),
      );
      pageFixture.detectChanges();
      expect(page.filterTabs()[0].text).toBe('All');
      expect(page.resources()).toEqual([]);
      expect(page.totalItemsCount()).toBeUndefined();
      expect(page.hasMore()).toBe(false);
      expect(page.loading()).toBe(true);
      tableResponse.next({ ...result, nextCursor: 'next' });
      const oldTableResponse = tableResponse;
      const oldCountResponse = countResponse;
      pageFixture.componentRef.setInput(
        'context',
        buildContext({
          ...filteredContext,
          portalPermissions: { clusters: ['get'] },
        })(),
      );
      const calls = mockOpenSearchService.listResources.mock.calls.length;
      page.list();
      expect(oldTableResponse.observed).toBe(false);
      expect(page.loading()).toBe(false);
      pageFixture.detectChanges();
      expect(oldTableResponse.observed).toBe(false);
      expect(oldCountResponse.observed).toBe(false);
      expect(mockOpenSearchService.listResources).toHaveBeenCalledTimes(calls);
      expect(page.resources()).toEqual([]);
      expect(page.totalItemsCount()).toBeUndefined();
      expect(page.hasMore()).toBe(false);
      expect(page.filterTabs()[0].text).toBe('All');
      expect(page.error()?.status).toBe(403);
      expect(page.loading()).toBe(false);

      tableResponse = new Subject<OpenSearchResult>();
      countResponse = new Subject<OpenSearchResult>();
      pageFixture.componentRef.setInput(
        'context',
        buildContext(filteredContext)(),
      );
      pageFixture.detectChanges();
      expect(tableResponse.observed).toBe(true);
      expect(countResponse.observed).toBe(true);
      pageFixture.destroy();
      expect(tableResponse.observed).toBe(false);
      expect(countResponse.observed).toBe(false);
    });

    it.each(['result', 'error'])(
      'ignores stale %s and counts before the context effect runs',
      (completion) => {
        const oldTableResponse = new Subject<OpenSearchResult>();
        const oldCountResponse = new Subject<OpenSearchResult>();
        const newTableResponse = new Subject<OpenSearchResult>();
        mockOpenSearchService.listResources.mockImplementation(
          (_context, request) =>
            request.limit === 1
              ? oldCountResponse.asObservable()
              : oldTableResponse.asObservable(),
        );
        const pageFixture = createComponent(filteredContext);
        const page = pageFixture.componentInstance;
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const newContext = buildContext()();
        pageFixture.componentRef.setInput('context', newContext);
        if (completion === 'error') {
          oldTableResponse.error(new HttpErrorResponse({ status: 500 }));
        } else {
          oldTableResponse.next({ ...result, nextCursor: 'stale' });
          oldTableResponse.complete();
        }
        oldCountResponse.next(result);
        oldCountResponse.complete();
        expect(page.error()).toBeNull();
        expect(page.resources()).toEqual([]);
        expect(page.totalItemsCount()).toBeUndefined();
        expect(page.hasMore()).toBe(false);
        expect(page.loading()).toBe(true);
        expect(page['filterCounts']()).toEqual({});

        mockOpenSearchService.listResources.mockReturnValue(
          newTableResponse.asObservable(),
        );
        pageFixture.detectChanges();
        expect(mockOpenSearchService.listResources).toHaveBeenLastCalledWith(
          newContext,
          expect.objectContaining({ resource: 'clusters' }),
        );
        expect(page.filterTabs()).toEqual([]);
        expect(page.loading()).toBe(true);
        newTableResponse.next(result);
        newTableResponse.complete();
        expect(page.resources()).toEqual(result.results);
        expect(page.loading()).toBe(false);
      },
    );
  });

  describe('loadFilterCounts (via ngOnInit)', () => {
    it('does nothing when no filters are defined', () => {
      // Default fixture has no filters — only the list() call from ngOnInit
      const listCalls = mockOpenSearchService.listResources.mock.calls.length;
      // With no filters there should be exactly 1 call (list), no extra calls for counts
      expect(listCalls).toBe(1);
    });

    it('does nothing when canDo("list") is false', () => {
      mockOpenSearchService.listResources.mockClear();
      createComponent({
        portalPermissions: { clusters: ['get'] },
        resourceDefinition: {
          permissionsDefinition: { resource: 'clusters' },
          ui: {
            listView: {
              filters: [{ label: 'All', property: 'p', value: '*' }],
            },
          },
        },
      });
      // canDo('list') is false so neither list() nor loadFilterCounts() should call listResources
      expect(mockOpenSearchService.listResources).not.toHaveBeenCalled();
    });

    it('makes one listResources call per filter with limit:1,page:1', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 5 }),
      );

      // Clear previous calls from the outer beforeEach fixture before creating a new one
      mockOpenSearchService.listResources.mockClear();

      createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              filters: [
                { label: 'All', property: 'p', value: '*' },
                { label: 'Active', property: 'status', value: 'active' },
              ],
            },
          },
        },
      });

      // 1 list() call + 2 filter count calls = 3
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(3);

      // The filter count calls use limit:1,page:1
      const countCalls = mockOpenSearchService.listResources.mock.calls.filter(
        (call) => call[1].limit === 1 && call[1].page === 1,
      );
      expect(countCalls).toHaveLength(2);
    });
  });

  describe('submitSearch', () => {
    it('sets searchKey, resets currentPage to 1, and triggers list()', () => {
      component.currentPage.set(3);
      component.searchControl().value.set('my query');

      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;
      component.submitSearch();

      expect(component.searchKey()).toBe('my query');
      expect(component.currentPage()).toBe(1);
      fixture.detectChanges();
      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore + 1,
      );
    });

    it('forwards an empty string to searchKey when the control is cleared', () => {
      component.searchControl().value.set('');
      component.submitSearch();
      expect(component.searchKey()).toBe('');
    });
  });

  describe('list() with searchKey', () => {
    it('sends the typed query to listResources when searchKey is set', () => {
      component.searchKey.set('hello');
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      component.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1]).toEqual(expect.objectContaining({ q: 'hello' }));
    });

    it('falls back to q: "*" when searchKey is empty string', () => {
      component.searchKey.set('');
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      component.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1]).toEqual(expect.objectContaining({ q: '*' }));
    });

    it('falls back to q: "*" when searchKey is whitespace only', () => {
      component.searchKey.set('   ');
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      component.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1]).toEqual(expect.objectContaining({ q: '*' }));
    });
  });

  describe('Luigi node parameter state', () => {
    const filterContext = {
      resourceDefinition: {
        ui: {
          listView: {
            filters: [
              { label: 'All' },
              {
                label: 'Active resources',
                property: 'status',
                value: 'active',
              },
              {
                label: 'Inactive',
                property: 'status',
                value: 'inactive',
                default: true,
              },
            ],
          },
        },
      },
    };

    it('waits until required inputs are set before reading node parameters', () => {
      const client = buildLuigiClient();
      const freshFixture = TestBed.createComponent(SearchListDynamicPage);
      expect(client.getNodeParams).not.toHaveBeenCalled();

      freshFixture.componentRef.setInput('context', buildContext()());
      freshFixture.componentRef.setInput('LuigiClient', client);
      freshFixture.detectChanges();

      expect(client.getNodeParams).toHaveBeenCalledWith(true);
    });

    it('reloads client parameters and the default tab when the client changes', () => {
      const pageFixture = createComponent(
        filterContext,
        buildLuigiClient({ tab: 'active-resources' }),
      );
      const page = pageFixture.componentInstance;
      expect(page.selectedSearchFilter()?.label).toBe('Active resources');

      pageFixture.componentRef.setInput(
        'LuigiClient',
        buildLuigiClient({ q: 'new query' }),
      );
      pageFixture.detectChanges();
      expect(page.selectedSearchFilter()?.label).toBe('Inactive');
      expect(page.searchControl().value()).toBe('new query');
      expect(mockOpenSearchService.listResources).toHaveBeenCalledWith(
        page.context(),
        expect.objectContaining({
          q: 'new query',
          filters: { status: 'inactive' },
        }),
      );
    });

    it('restores the query, pagination and selected tab from desanitised node parameters', () => {
      const query = 'widgets <active> "quoted" / &';
      const client = buildLuigiClient({
        q: query,
        page: '3',
        limit: '10',
        tab: 'active-resources',
      });
      const freshFixture = createComponent(filterContext, client);
      const freshComponent = freshFixture.componentInstance;

      expect(client.getNodeParams).toHaveBeenCalledWith(true);
      expect(freshComponent.searchControl().value()).toBe(query);
      expect(freshComponent.searchKey()).toBe(query);
      expect(freshComponent.currentPage()).toBe(3);
      expect(freshComponent.paginationLimit()).toBe(10);
      expect(freshComponent.selectedSearchFilter()?.label).toBe(
        'Active resources',
      );
      expect(mockOpenSearchService.listResources).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          q: query,
          page: 3,
          limit: 10,
          filters: { status: 'active' },
        }),
      );
      expect(client.addNodeParams).not.toHaveBeenCalled();
    });

    it.each([undefined, '', '0', '-1', '1.5', 'invalid', 'Infinity'])(
      'uses the first page for invalid page %s',
      (page) => {
        const freshFixture = createComponent({}, buildLuigiClient({ page }));
        expect(freshFixture.componentInstance.currentPage()).toBe(1);
        expect(mockOpenSearchService.listResources).toHaveBeenLastCalledWith(
          expect.anything(),
          expect.objectContaining({ page: 1 }),
        );
      },
    );

    it.each([undefined, '', '0', '-1', '15', 'invalid'])(
      'uses the default page size for unsupported limit %s',
      (limit) => {
        const freshFixture = createComponent({}, buildLuigiClient({ limit }));
        expect(freshFixture.componentInstance.paginationLimit()).toBe(20);
      },
    );

    it.each(['5', '10', '20', '50', '100'])(
      'restores the supported page size %s',
      (limit) => {
        const freshFixture = createComponent({}, buildLuigiClient({ limit }));
        expect(freshFixture.componentInstance.paginationLimit()).toBe(
          Number(limit),
        );
      },
    );

    it('keeps the configured default tab when the stored tab is unknown', () => {
      const freshFixture = createComponent(
        filterContext,
        buildLuigiClient({ tab: 'removed-tab' }),
      );
      expect(freshFixture.componentInstance.selectedSearchFilter()?.label).toBe(
        'Inactive',
      );
    });

    it('does not seed state from core search parameters', () => {
      history.replaceState(
        null,
        '',
        '/?q=core-query&page=4&limit=100&tab=active-resources&namespace=team-a',
      );
      const client = buildLuigiClient();
      const freshFixture = createComponent({}, client);

      expect(freshFixture.componentInstance.searchKey()).toBe('');
      expect(freshFixture.componentInstance.currentPage()).toBe(1);
      expect(freshFixture.componentInstance.paginationLimit()).toBe(20);
      expect(client.addNodeParams).not.toHaveBeenCalled();
    });

    it('writes only owned node parameters without directly changing the core URL', () => {
      history.replaceState(null, '', '/?namespace=team-a');
      const client = buildLuigiClient({ unrelated: 'keep-me' });
      const freshFixture = createComponent({}, client);
      const freshComponent = freshFixture.componentInstance;
      const replaceState = vi.spyOn(history, 'replaceState');
      freshComponent.searchKey.set('widgets');
      freshComponent.currentPage.set(3);
      freshComponent.paginationLimit.set(10);
      freshComponent.list();

      expect(client.addNodeParams).toHaveBeenCalledWith(
        { q: 'widgets', page: '3', limit: '10', tab: undefined },
        false,
      );
      expect(client.getNodeParams()).toEqual({ unrelated: 'keep-me' });
      expect(window.location.search).toBe('?namespace=team-a');
      expect(replaceState).not.toHaveBeenCalled();
      replaceState.mockRestore();
    });

    it('does not request another Luigi configuration update when its parameters already match', () => {
      const client = buildLuigiClient({
        q: 'widgets',
        page: '2',
        limit: '10',
        unrelated: 'keep-me',
      });
      const freshFixture = createComponent({}, client);
      freshFixture.componentInstance.list();

      expect(client.addNodeParams).not.toHaveBeenCalled();
      client.getNodeParams.mockReturnValue({
        q: 'changed-in-shell',
        page: '2',
        limit: '10',
      });
      freshFixture.componentInstance.list();
      expect(client.addNodeParams).toHaveBeenCalledOnce();
    });

    it('clears stale query and page parameters when the search is cleared', () => {
      const client = buildLuigiClient({
        q: 'old-query',
        page: '3',
        limit: '10',
      });
      const freshFixture = createComponent({}, client);
      freshFixture.componentInstance.clearSearch();

      expect(freshFixture.componentInstance.searchControl().value()).toBe('');
      expect(freshFixture.componentInstance.searchKey()).toBe('');
      expect(freshFixture.componentInstance.currentPage()).toBe(1);
      expect(client.addNodeParams).toHaveBeenCalledWith(
        { q: undefined, page: undefined, limit: '10', tab: undefined },
        false,
      );
    });

    it('clears stale page parameters when the query or page size changes', () => {
      const client = buildLuigiClient({ q: 'old-query', page: '3' });
      const freshFixture = createComponent({}, client);
      const freshComponent = freshFixture.componentInstance;
      freshComponent.searchControl().value.set('new-query');
      freshComponent.submitSearch();
      expect(client.addNodeParams).toHaveBeenLastCalledWith(
        { q: 'new-query', page: undefined, limit: undefined, tab: undefined },
        false,
      );

      freshComponent.currentPage.set(2);
      freshComponent.onLimitChange(10);
      expect(client.addNodeParams).toHaveBeenLastCalledWith(
        { q: 'new-query', page: undefined, limit: '10', tab: undefined },
        false,
      );
    });

    it('persists the tab slug and resets the page when a different tab is selected', () => {
      const client = buildLuigiClient({ page: '3', tab: 'active-resources' });
      const freshFixture = createComponent(filterContext, client);
      freshFixture.componentInstance['onFilterTabSelect'](2);

      expect(freshFixture.componentInstance.currentPage()).toBe(1);
      expect(client.addNodeParams).toHaveBeenLastCalledWith(
        { q: undefined, page: undefined, limit: undefined, tab: 'inactive' },
        false,
      );
    });
  });

  describe('baselineFilter', () => {
    it('baseline resolved + kcpPath present: list() sends merged filters', () => {
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      const f = createComponent({
        kcpPath: '/ws/test',
        resourceDefinition: {
          entityCollection: 'clusters',
          ui: {
            listView: {
              baselineFilters: [
                { property: 'workspace_path', value: '{context.kcpPath}' },
              ],
            },
          },
        },
      });

      // list() is called on init — grab the most recent call
      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].filters).toEqual({ workspace_path: '/ws/test' });

      // No extra tab rendered for the baseline filter
      expect(f.componentInstance.filterTabs()).toHaveLength(0);
    });

    it('baseline unresolved (kcpPath missing): list() sends no filters and logs debug', () => {
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      const debugSpy = vi
        .spyOn(console, 'debug')
        .mockImplementation(() => undefined);

      createComponent({
        // kcpPath intentionally absent
        resourceDefinition: {
          entityCollection: 'clusters',
          ui: {
            listView: {
              baselineFilters: [
                { property: 'workspace_path', value: '{context.kcpPath}' },
              ],
            },
          },
        },
      });

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      // Unresolved baseline entry is skipped → filters should be undefined
      expect(lastCall[1].filters).toBeUndefined();
      expect(debugSpy).toHaveBeenCalledWith(
        'baselineFilter skipped (unresolved value)',
        'workspace_path',
        '{context.kcpPath}',
      );
    });

    it('baseline + selected tab on same property: tab value wins', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 0 }),
      );
      mockOpenSearchService.listResources.mockClear();

      const f = createComponent({
        kcpPath: '/baseline',
        resourceDefinition: {
          entityCollection: 'clusters',
          ui: {
            listView: {
              baselineFilters: [
                { property: 'workspace_path', value: '{context.kcpPath}' },
              ],
              filters: [
                { label: 'Tab', property: 'workspace_path', value: '/tab' },
              ],
            },
          },
        },
      });

      // Explicitly trigger list() after init to ensure the selected tab filter is merged
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 0 }),
      );
      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      // Tab value (/tab) must win over baseline value (/baseline)
      expect(lastCall[1].filters).toEqual({ workspace_path: '/tab' });
    });

    it('loadFilterCounts carries baseline merged into each per-tab count query', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 5 }),
      );
      mockOpenSearchService.listResources.mockClear();

      createComponent({
        kcpPath: '/ws/test',
        resourceDefinition: {
          entityCollection: 'clusters',
          ui: {
            listView: {
              baselineFilters: [
                { property: 'workspace_path', value: '{context.kcpPath}' },
              ],
              filters: [
                { label: 'All', property: 'status', value: '*' },
                { label: 'Active', property: 'status', value: 'active' },
              ],
            },
          },
        },
      });

      // 1 list() + 2 filter count calls = 3 total
      const countCalls = mockOpenSearchService.listResources.mock.calls.filter(
        (call) => call[1].limit === 1 && call[1].page === 1,
      );
      expect(countCalls).toHaveLength(2);

      // Every count call must include the baseline filter merged in
      for (const call of countCalls) {
        expect(call[1].filters).toEqual(
          expect.objectContaining({ workspace_path: '/ws/test' }),
        );
      }
    });
  });

  // ─── Search properties and sortable properties ─────────────────────────────

  describe('searchProperties computed', () => {
    it('collects non-empty string properties from listView.fields in config order', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [
                { property: 'metadata.name', label: 'Name' },
                { property: 'metadata.namespace', label: 'Namespace' },
                { property: 'spec.description', label: 'Description' },
              ],
            },
          },
        },
      });
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].fields).toEqual([
        'metadata.name',
        'metadata.namespace',
        'spec.description',
      ]);
    });

    it('deduplicates repeated properties', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [
                { property: 'metadata.name', label: 'Name' },
                { property: 'metadata.name', label: 'Also Name' },
              ],
            },
          },
        },
      });
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].fields).toEqual(['metadata.name']);
    });

    it('omits fields when listView.fields is empty', () => {
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      component.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      // empty fields array → fields param omitted (falsy)
      expect(lastCall[1].fields).toBeFalsy();
    });
  });

  describe('sortableProperties computed', () => {
    it('includes only fields with columnSettings.sortable === true', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              showSortSettings: true,
              fields: [
                {
                  property: 'metadata.name',
                  columnSettings: { sortable: true },
                },
                {
                  property: 'metadata.namespace',
                  columnSettings: { sortable: true },
                },
                { property: 'spec.description' },
              ],
            },
          },
        },
      });
      expect(f.componentInstance['sortableProperties']()).toEqual([
        'metadata.name',
        'metadata.namespace',
      ]);
    });

    it('returns empty array when no field is sortable', () => {
      expect(component['sortableProperties']()).toEqual([]);
    });
  });

  // ─── showSortSettings ──────────────────────────────────────────────────────

  describe('showSortSettings', () => {
    const sortableContext = {
      resourceDefinition: {
        ui: {
          listView: {
            showSortSettings: true,
            fields: [
              { property: 'metadata.name', columnSettings: { sortable: true } },
            ],
          },
        },
      },
    };

    it('is true when showSortSettings:true, sortable columns exist, and no error', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      const f = createComponent(sortableContext);
      expect(f.componentInstance.showSortSettings()).toBe(true);
    });

    it('is false when showSortSettings is absent', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [
                {
                  property: 'metadata.name',
                  columnSettings: { sortable: true },
                },
              ],
            },
          },
        },
      });
      expect(f.componentInstance.showSortSettings()).toBe(false);
    });

    it('is false when no sortable columns exist', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              showSortSettings: true,
              fields: [{ property: 'metadata.name' }],
            },
          },
        },
      });
      expect(f.componentInstance.showSortSettings()).toBe(false);
    });

    it('is false when there is an error', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      const f = createComponent(sortableContext);
      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => ({ status: 500 })),
      );
      f.componentInstance.list();
      expect(f.componentInstance.showSortSettings()).toBe(false);
    });
  });

  // ─── readyCondition forced sortable:false ──────────────────────────────────

  describe('columns() — readyCondition sortable flag', () => {
    it('forces readyCondition columnSettings.sortable to false', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: { listView: { fields: [] } },
          readyCondition: {
            property: 'status.ready',
            columnSettings: { sortable: true },
          },
        },
      });
      const readyCols = f.componentInstance
        .columns()
        .filter((c) => c.property === 'status.ready');
      expect(readyCols[0].columnSettings?.sortable).toBe(false);
    });
  });

  // ─── list() and loadFilterCounts() with fields ────────────────────────────

  describe('list() sends fields from searchProperties', () => {
    it('passes fields to the result request', () => {
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [
                { property: 'metadata.name', label: 'Name' },
                { property: 'spec.tags', label: 'Tags' },
              ],
            },
          },
        },
      });
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].fields).toEqual(['metadata.name', 'spec.tags']);
    });
  });

  describe('loadFilterCounts() sends fields from searchProperties', () => {
    it('passes fields to each count request', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 0 }),
      );
      mockOpenSearchService.listResources.mockClear();

      createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [{ property: 'metadata.name', label: 'Name' }],
              filters: [{ label: 'All' }],
            },
          },
        },
      });

      const countCalls = mockOpenSearchService.listResources.mock.calls.filter(
        (call) => call[1].limit === 1,
      );
      expect(countCalls.length).toBeGreaterThan(0);
      for (const call of countCalls) {
        expect(call[1].fields).toEqual(['metadata.name']);
      }
    });
  });

  // ─── getEffectiveFields intersection forwarded to list() and counts ──────

  describe('list() and loadFilterCounts() use getEffectiveFields intersection', () => {
    it('sends only the indexed subset in list() when getEffectiveFields returns a subset', () => {
      mockOpenSearchService.getEffectiveFields.mockImplementation(
        (_ctx, _res, _cands) => of(['metadata.name']),
      );
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [
                { property: 'metadata.name', label: 'Name' },
                { property: 'spec.description', label: 'Description' },
              ],
            },
          },
        },
      });
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].fields).toEqual(['metadata.name']);
    });

    it('omits fields in list() when getEffectiveFields returns []', () => {
      mockOpenSearchService.getEffectiveFields.mockReturnValue(of([]));
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      const f = createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [{ property: 'metadata.name', label: 'Name' }],
            },
          },
        },
      });
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].fields).toBeFalsy();
    });

    it('omits fields in count requests when getEffectiveFields returns []', () => {
      mockOpenSearchService.getEffectiveFields.mockReturnValue(of([]));
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os', totalCount: 0 }),
      );

      createComponent({
        resourceDefinition: {
          ui: {
            listView: {
              fields: [{ property: 'metadata.name', label: 'Name' }],
              filters: [{ label: 'All' }],
            },
          },
        },
      });

      const countCalls = mockOpenSearchService.listResources.mock.calls.filter(
        (call) => call[1].limit === 1,
      );
      expect(countCalls.length).toBeGreaterThan(0);
      for (const call of countCalls) {
        expect(call[1].fields).toBeFalsy();
      }
    });
  });

  // ─── showSortSettings absent — sort not restored from URL params ───────────

  describe('restoreStateFromNodeParams — sort not restored when showSortSettings is absent', () => {
    it('leaves appliedSort null and sends no sort when showSortSettings is absent and sort params are in the URL', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      const f = createComponent(
        {
          resourceDefinition: {
            entityCollection: 'clusters',
            ui: {
              listView: {
                // showSortSettings intentionally NOT set
                fields: [
                  {
                    property: 'metadata.name',
                    columnSettings: { sortable: true },
                  },
                ],
              },
            },
          },
        },
        buildLuigiClient({ sort: 'metadata.name', ascending: 'false' }),
      );

      expect(f.componentInstance.appliedSort()).toBeNull();

      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      f.componentInstance.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].sort).toBeUndefined();
    });
  });

  // ─── applySort ─────────────────────────────────────────────────────────────

  describe('applySort', () => {
    const sortableCtx = {
      resourceDefinition: {
        ui: {
          listView: {
            showSortSettings: true,
            fields: [
              {
                property: 'metadata.name',
                columnSettings: { sortable: true },
              },
            ],
          },
        },
      },
    };

    it('is a no-op when the sort is unchanged (same property and direction)', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      const f = createComponent(sortableCtx);
      f.componentInstance.applySort({
        property: 'metadata.name',
        ascending: true,
      });
      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;

      f.componentInstance.applySort({
        property: 'metadata.name',
        ascending: true,
      });

      expect(mockOpenSearchService.listResources.mock.calls.length).toBe(
        callsBefore,
      );
    });

    it('resets page to 1 when the sort changes', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      const f = createComponent(sortableCtx);
      f.componentInstance.currentPage.set(3);

      f.componentInstance.applySort({
        property: 'metadata.name',
        ascending: false,
      });

      expect(f.componentInstance.currentPage()).toBe(1);
    });

    it('applies null sort and triggers a list()', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      const f = createComponent(sortableCtx);
      f.componentInstance.applySort({
        property: 'metadata.name',
        ascending: true,
      });
      const callsBefore = mockOpenSearchService.listResources.mock.calls.length;

      f.componentInstance.applySort(null);

      expect(f.componentInstance.appliedSort()).toBeNull();
      expect(
        mockOpenSearchService.listResources.mock.calls.length,
      ).toBeGreaterThan(callsBefore);
    });

    it('sends sort and ascending in the list() request after applySort', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      const f = createComponent(sortableCtx);
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );

      f.componentInstance.applySort({
        property: 'metadata.name',
        ascending: false,
      });

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].sort).toEqual({
        property: 'metadata.name',
        ascending: false,
      });
    });

    it('does not include sort in the list request when appliedSort is null', () => {
      mockOpenSearchService.listResources.mockClear();
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      component.list();

      const lastCall = mockOpenSearchService.listResources.mock.calls.at(-1)!;
      expect(lastCall[1].sort).toBeUndefined();
    });
  });

  // ─── appliedSort linkedSignal ──────────────────────────────────────────────

  describe('appliedSort after a context change', () => {
    const sortedLuigiClient = () =>
      buildLuigiClient({ sort: 'metadata.name', ascending: 'false' });

    it('keeps the sort from the node params when the sorted column is still sortable', () => {
      const f = createComponent(
        {
          resourceDefinition: {
            ui: {
              listView: {
                showSortSettings: true,
                fields: [
                  {
                    property: 'metadata.name',
                    columnSettings: { sortable: true },
                  },
                ],
              },
            },
          },
        },
        sortedLuigiClient(),
      );

      f.componentRef.setInput(
        'context',
        buildContext({
          resourceDefinition: {
            ui: {
              listView: {
                showSortSettings: true,
                fields: [
                  {
                    property: 'metadata.name',
                    columnSettings: { sortable: true },
                  },
                  {
                    property: 'metadata.namespace',
                    columnSettings: { sortable: true },
                  },
                ],
              },
            },
          },
        })(),
      );
      f.detectChanges();

      expect(f.componentInstance.appliedSort()).toEqual({
        property: 'metadata.name',
        ascending: false,
      });
    });

    it('drops the sort from the node params when the sorted column is no longer sortable', () => {
      const f = createComponent(
        {
          resourceDefinition: {
            ui: {
              listView: {
                showSortSettings: true,
                fields: [
                  {
                    property: 'metadata.name',
                    columnSettings: { sortable: true },
                  },
                  {
                    property: 'metadata.namespace',
                    columnSettings: { sortable: true },
                  },
                ],
              },
            },
          },
        },
        sortedLuigiClient(),
      );
      expect(f.componentInstance.appliedSort()).not.toBeNull();

      f.componentRef.setInput(
        'context',
        buildContext({
          resourceDefinition: {
            ui: {
              listView: {
                showSortSettings: true,
                fields: [
                  { property: 'metadata.name' },
                  {
                    property: 'metadata.namespace',
                    columnSettings: { sortable: true },
                  },
                ],
              },
            },
          },
        })(),
      );
      f.detectChanges();

      expect(f.componentInstance.appliedSort()).toBeNull();
    });
  });

  // ─── Node parameter writes for sort ───────────────────────────────────────

  describe('list() node params — sort', () => {
    const sortCtx = {
      resourceDefinition: {
        ui: {
          listView: {
            showSortSettings: true,
            fields: [
              {
                property: 'metadata.name',
                columnSettings: { sortable: true },
              },
            ],
          },
        },
      },
    };

    it('writes sort and ascending to node params when appliedSort is set', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      const client = buildLuigiClient();
      const f = createComponent(sortCtx, client);
      f.componentInstance.appliedSort.set({
        property: 'metadata.name',
        ascending: false,
      });
      client.addNodeParams.mockClear();

      f.componentInstance.list();

      expect(client.addNodeParams).toHaveBeenCalledWith(
        expect.objectContaining({
          sort: 'metadata.name',
          ascending: 'false',
        }),
        false,
      );
    });

    it('writes ascending as "true" (string) when sort.ascending is true', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      const client = buildLuigiClient();
      const f = createComponent(sortCtx, client);
      f.componentInstance.appliedSort.set({
        property: 'metadata.name',
        ascending: true,
      });
      client.addNodeParams.mockClear();

      f.componentInstance.list();

      expect(client.addNodeParams).toHaveBeenCalledWith(
        expect.objectContaining({ ascending: 'true' }),
        false,
      );
    });

    it('omits sort and ascending from node params when appliedSort is null after a previous sort', () => {
      mockOpenSearchService.listResources.mockReturnValue(
        listSubject.asObservable(),
      );
      // Start with sort params set so the first list() call writes them
      const client = buildLuigiClient({
        sort: 'metadata.name',
        ascending: 'false',
      });
      const f = createComponent(sortCtx, client);
      f.componentInstance.appliedSort.set({
        property: 'metadata.name',
        ascending: false,
      });

      // Now clear the sort
      f.componentInstance.appliedSort.set(null);
      client.addNodeParams.mockClear();
      f.componentInstance.list();

      expect(client.addNodeParams).toHaveBeenCalledWith(
        expect.objectContaining({
          sort: undefined,
          ascending: undefined,
        }),
        false,
      );
    });
  });

  // ─── restoreStateFromNodeParams — sort ────────────────────────────────────

  describe('restoreStateFromNodeParams — sort', () => {
    const sortCtx = {
      resourceDefinition: {
        entityCollection: 'clusters',
        ui: {
          listView: {
            showSortSettings: true,
            fields: [
              {
                property: 'metadata.name',
                columnSettings: { sortable: true },
              },
            ],
          },
        },
      },
    };

    it('restores a valid sort property with ascending=true as default', () => {
      const f = createComponent(
        sortCtx,
        buildLuigiClient({ sort: 'metadata.name' }),
      );
      expect(f.componentInstance.appliedSort()).toEqual({
        property: 'metadata.name',
        ascending: true,
      });
    });

    it("restores ascending=false when ascending param is 'false'", () => {
      const f = createComponent(
        sortCtx,
        buildLuigiClient({ sort: 'metadata.name', ascending: 'false' }),
      );
      expect(f.componentInstance.appliedSort()).toEqual({
        property: 'metadata.name',
        ascending: false,
      });
    });

    it("treats ascending as true for any value other than 'false'", () => {
      for (const val of ['true', '1', 'yes', '']) {
        const f = createComponent(
          sortCtx,
          buildLuigiClient({ sort: 'metadata.name', ascending: val }),
        );
        expect(f.componentInstance.appliedSort()?.ascending).toBe(true);
      }
    });

    it('ignores a sort property that is not in the sortable list', () => {
      const f = createComponent(
        sortCtx,
        buildLuigiClient({ sort: 'unknown.field' }),
      );
      expect(f.componentInstance.appliedSort()).toBeNull();
    });

    it('leaves appliedSort as null when sort param is absent', () => {
      const f = createComponent(sortCtx, buildLuigiClient());
      expect(f.componentInstance.appliedSort()).toBeNull();
    });

    it('does not call addNodeParams after restoring an already-matching sort (no loop)', () => {
      const client = buildLuigiClient({
        sort: 'metadata.name',
        ascending: 'false',
      });
      createComponent(sortCtx, client);

      // After restore the node params already match what list() would write,
      // so addNodeParams must not be called.
      expect(client.addNodeParams).not.toHaveBeenCalled();
    });
  });

  // ─── Error branches reset sortSettingsOpen ────────────────────────────────

  describe('list() — error branches close the sort settings dialog', () => {
    const sortCtx = {
      resourceDefinition: {
        ui: {
          listView: {
            showSortSettings: true,
            fields: [
              {
                property: 'metadata.name',
                columnSettings: { sortable: true },
              },
            ],
          },
        },
      },
    };

    it('sets sortSettingsOpen to false on a request error', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockOpenSearchService.listResources.mockReturnValue(
        of({ results: [], nextCursor: '', source: 'os' }),
      );
      const f = createComponent(sortCtx);
      f.componentInstance.sortSettingsOpen.set(true);

      mockOpenSearchService.listResources.mockReturnValue(
        throwError(() => ({ status: 500 })),
      );
      f.componentInstance.list();

      expect(f.componentInstance.sortSettingsOpen()).toBe(false);
    });

    it('sets sortSettingsOpen to false when canDo("list") returns false', () => {
      const f = createComponent({
        ...sortCtx,
        portalPermissions: { clusters: ['get'] },
        resourceDefinition: {
          ...sortCtx.resourceDefinition,
          permissionsDefinition: { resource: 'clusters' },
        },
      });
      f.componentInstance.sortSettingsOpen.set(true);

      f.componentInstance.list();

      expect(f.componentInstance.sortSettingsOpen()).toBe(false);
    });
  });
});
