import { OpenSearchRequest, OpenSearchService } from './open-search.service';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ResourceNodeContext } from '@platform-mesh/portal-ui-lib/services';
import { EMPTY, firstValueFrom, of, throwError } from 'rxjs';
import { MockedObject } from 'vitest';
import { mock } from 'vitest-mock-extended';

describe('OpenSearchService', () => {
  let service: OpenSearchService;
  let mockHttpClient: MockedObject<HttpClient>;

  const baseContext: ResourceNodeContext = {
    token: 'tkn',
    portalContext: {
      crdGatewayApiUrl: 'https://gw.example/graphql',
      openSearchApiUrl: 'https://os.example/search',
    },
    resourceDefinition: {
      apiGroup: 'core',
      version: 'v1',
      entity: 'TestKind',
      entityCollection: 'testkinds',
    },
  };

  const sampleHit = {
    id: 'r1',
    score: 1,
    kind: 'TestKind',
    name: 'res1',
    namespace: 'ns',
    apiGroup: 'core',
    apiVersion: 'v1',
    workspacePath: '',
    clusterName: '',
    organizationId: '',
    organizationName: '',
    accountId: '',
    accountName: '',
    source: {
      default_fields: { 'metadata.name': 'res1' },
      filterable_fields: {},
      semantic_fields: {},
    },
  };

  beforeEach(() => {
    mockHttpClient = mock();

    TestBed.configureTestingModule({
      providers: [
        OpenSearchService,
        { provide: HttpClient, useValue: mockHttpClient },
      ],
    });

    service = TestBed.inject(OpenSearchService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('listResources', () => {
    it('should call the openSearchApiUrl with auth header and query params', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [sampleHit], source: 'os', nextCursor: 'c1' }),
      );

      const request: OpenSearchRequest = {
        q: 'foo',
        resource: 'testkinds',
        limit: 5,
        cursor: 'prev',
      };

      const result = await firstValueFrom(
        service.listResources(baseContext, request),
      );

      expect(mockHttpClient.get).toHaveBeenCalledWith(
        'https://os.example/search',
        expect.objectContaining({
          headers: { Authorization: 'Bearer tkn' },
          params: expect.anything(),
        }),
      );
      expect(result.nextCursor).toBe('c1');
      expect(result.results[0]).toEqual(
        expect.objectContaining({
          id: 'r1',
          metadata: { name: 'res1' },
        }),
      );
    });

    it('should emit an error when openSearchApiUrl is missing', async () => {
      const ctx = {
        ...baseContext,
        portalContext: { crdGatewayApiUrl: 'x' },
      } as ResourceNodeContext;

      await expect(
        firstValueFrom(service.listResources(ctx, { q: 'a' })),
      ).rejects.toThrow(
        'OPENMFP_PORTAL_CONTEXT_OPEN_SEARCH_API_URL env variable is missing!',
      );
    });
  });

  describe('asReadResources', () => {
    it('should map OpenSearchResult to ReadResourcesResult', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [sampleHit], source: 'os', nextCursor: 'next1' }),
      );

      const result = await firstValueFrom(
        service
          .asReadResources()
          .list(
            baseContext,
            { limit: 5, cursor: 'prev' },
            { q: 'foo', resource: 'testkinds' },
          ),
      );

      expect(result.items).toHaveLength(1);
      expect(result.nextCursor).toBe('next1');
      expect(result.remainingItemCount).toBeUndefined();
      expect(result.resourceVersion).toBeUndefined();
    });

    it('should default the resource from resourceDefinition.entityCollection', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(service.asReadResources().list(baseContext, {}, {}));

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.get('resource')).toBe('testkinds');
      expect(params.get('q')).toBe('*');
    });

    it('should handle a missing resourceDefinition gracefully when no resource is given', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      const ctx = {
        ...baseContext,
        resourceDefinition: undefined,
      } as ResourceNodeContext;

      const result = await firstValueFrom(
        service.asReadResources().list(ctx, {}, { q: 'x' }),
      );

      expect(result.items).toEqual([]);
      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      // resource should not be set when neither param nor resourceDefinition provides it
      expect(params.has('resource')).toBe(false);
    });

    it('should return EMPTY for subscribe', async () => {
      const subscribed = service.asReadResources().subscribe(baseContext, {});

      // EMPTY completes immediately without emitting
      const events: unknown[] = [];
      let completed = false;
      subscribed.subscribe({
        next: (v) => events.push(v),
        complete: () => (completed = true),
      });

      expect(events).toEqual([]);
      expect(completed).toBe(true);
      expect(subscribed).toBe(EMPTY);
    });

    /**
     * The adapter forwards the caller's `filter: "field=value"` shape as the
     * search API's native `filter.<field>=<value>` query param, leaving `q` as
     * the free-text term. These tests pin the wire shape end to end so a
     * regression (e.g. someone folding filters back into `q`) fails loudly.
     */
    describe('filter → filter.<field> query param', () => {
      it('sends the filter as filter.<field>=<value> and leaves q untouched', async () => {
        mockHttpClient.get.mockReturnValue(
          of({ results: [], source: 'os', nextCursor: '' }),
        );

        await firstValueFrom(
          service.asReadResources().list(
            baseContext,
            {},
            {
              q: 'oprt',
              resource: 'testkinds',
              filter: 'metadata.namespace=default',
            },
          ),
        );

        const params = mockHttpClient.get.mock.calls[0][1]
          ?.params as HttpParams;
        expect(params.get('q')).toBe('oprt');
        expect(params.get('filter.metadata.namespace')).toBe('default');
        // The filter is not folded into q, and there is no bare `filter` param.
        expect(params.get('q')).not.toContain('AND');
        expect(params.has('filter')).toBe(false);
      });

      it('sends filter.<field> even when q is empty (q defaults to "*")', async () => {
        mockHttpClient.get.mockReturnValue(
          of({ results: [], source: 'os', nextCursor: '' }),
        );

        await firstValueFrom(
          service.asReadResources().list(
            baseContext,
            {},
            {
              q: '',
              resource: 'testkinds',
              filter: 'metadata.namespace=default',
            },
          ),
        );

        const params = mockHttpClient.get.mock.calls[0][1]
          ?.params as HttpParams;
        expect(params.get('q')).toBe('*');
        expect(params.get('filter.metadata.namespace')).toBe('default');
      });

      it('sends only q when filter is absent', async () => {
        mockHttpClient.get.mockReturnValue(
          of({ results: [], source: 'os', nextCursor: '' }),
        );

        await firstValueFrom(
          service
            .asReadResources()
            .list(baseContext, {}, { q: 'oprt', resource: 'testkinds' }),
        );

        const params = mockHttpClient.get.mock.calls[0][1]
          ?.params as HttpParams;
        expect(params.get('q')).toBe('oprt');
        expect(params.has('filter')).toBe(false);
      });

      it('preserves reserved characters verbatim in the filter value', async () => {
        // No Lucene escaping any more — `kube-system` is sent as-is because
        // exact-match filters are a separate param, not part of the query DSL.
        mockHttpClient.get.mockReturnValue(
          of({ results: [], source: 'os', nextCursor: '' }),
        );

        await firstValueFrom(
          service.asReadResources().list(
            baseContext,
            {},
            {
              q: '',
              resource: 'testkinds',
              filter: 'metadata.namespace=kube-system',
            },
          ),
        );

        const params = mockHttpClient.get.mock.calls[0][1]
          ?.params as HttpParams;
        expect(params.get('filter.metadata.namespace')).toBe('kube-system');
      });
    });
  });

  /**
   * Direct unit tests for the filter-string parser. The adapter-level tests
   * above cover the happy path; these lock down edge cases (malformed filter,
   * empty inputs, values containing `=`). `parseFilter` is a private method, so
   * it's invoked through the instance.
   */
  describe('parseFilter', () => {
    const parse = (filter: string | undefined) =>
      service['parseFilter'](filter) as Record<string, string>;

    it('returns an empty object when the filter is undefined', () => {
      expect(parse(undefined)).toEqual({});
    });

    it('parses "field=value" into a single-entry map', () => {
      expect(parse('k=v')).toEqual({ k: 'v' });
    });

    it('treats a filter without `=` as absent', () => {
      expect(parse('nofilter')).toEqual({});
    });

    it('treats an empty-field filter as absent', () => {
      expect(parse('=v')).toEqual({});
    });

    it('treats an empty-value filter as absent', () => {
      expect(parse('k=')).toEqual({});
    });

    it('splits on the FIRST `=` so values may contain `=`', () => {
      expect(parse('k=v=w')).toEqual({ k: 'v=w' });
    });

    it('keeps reserved characters in the value verbatim', () => {
      expect(parse('metadata.namespace=kube-system')).toEqual({
        'metadata.namespace': 'kube-system',
      });
    });
  });

  describe('expandDotNotation (via listResources)', () => {
    it('preserves default-field description when filterable fields contain a nested spec', async () => {
      const hit = {
        ...sampleHit,
        source: {
          default_fields: {
            'spec.description': 'Workspace description',
            'spec.tags': ['team'],
          },
          filterable_fields: {
            spec: { type: 'workspace' },
            resource_counts: { components: 8 },
          },
          semantic_fields: {},
        },
      };
      const snapshot = structuredClone(hit);
      mockHttpClient.get.mockReturnValue(
        of({ results: [hit], source: 'os', nextCursor: '' }),
      );

      const result = await firstValueFrom(
        service.listResources(baseContext, { q: '*' }),
      );

      expect(result.results[0]['spec']).toEqual({
        description: 'Workspace description',
        tags: ['team'],
        type: 'workspace',
      });
      expect(result.results[0]['resource_counts']).toEqual({ components: 8 });
      expect(hit).toEqual(snapshot);
    });

    it('should expand dot-notation keys into nested objects on results', async () => {
      const nestedHit = {
        ...sampleHit,
        source: {
          default_fields: {
            'spec.replicas': 3,
            'spec.image': 'nginx',
          },
          filterable_fields: { 'metadata.namespace': 'ns' },
          semantic_fields: {},
        },
      };
      mockHttpClient.get.mockReturnValue(
        of({ results: [nestedHit], source: 'os', nextCursor: '' }),
      );

      const result = await firstValueFrom(
        service.listResources(baseContext, { q: 'x' }),
      );

      expect(result.results[0]).toEqual(
        expect.objectContaining({
          spec: { replicas: 3, image: 'nginx' },
          metadata: { namespace: 'ns' },
        }),
      );
    });
  });

  describe('buildParams — fields', () => {
    it('sends fields as a comma-joined string when the array is non-empty', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(
        service.listResources(baseContext, {
          q: '*',
          fields: ['metadata.name', 'metadata.namespace'],
        }),
      );

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.get('fields')).toBe('metadata.name,metadata.namespace');
    });

    it('omits the fields param when the array is empty', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(
        service.listResources(baseContext, { q: '*', fields: [] }),
      );

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.has('fields')).toBe(false);
    });

    it('omits the fields param when fields is undefined', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(service.listResources(baseContext, { q: '*' }));

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.has('fields')).toBe(false);
    });
  });

  describe('buildParams — sort', () => {
    it('sends sort and ascending=true when sort.ascending is true', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(
        service.listResources(baseContext, {
          q: '*',
          sort: { property: 'metadata.name', ascending: true },
        }),
      );

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.get('sort')).toBe('metadata.name');
      expect(params.get('ascending')).toBe('true');
    });

    it('sends ascending=false (literal string) when sort.ascending is false', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(
        service.listResources(baseContext, {
          q: '*',
          sort: { property: 'metadata.name', ascending: false },
        }),
      );

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.get('ascending')).toBe('false');
    });

    it('omits sort and ascending when sort is undefined', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(service.listResources(baseContext, { q: '*' }));

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.has('sort')).toBe(false);
      expect(params.has('ascending')).toBe(false);
    });

    it('does not send ascending without sort', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      // Passing sort:undefined explicitly should not produce ascending
      await firstValueFrom(
        service.listResources(baseContext, { q: '*', sort: undefined }),
      );

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.has('ascending')).toBe(false);
    });
  });

  describe('asReadResources — no fields or sort forwarded', () => {
    it('does not send fields or sort through the read-resources adapter', async () => {
      mockHttpClient.get.mockReturnValue(
        of({ results: [], source: 'os', nextCursor: '' }),
      );

      await firstValueFrom(
        service.asReadResources().list(baseContext, {}, { q: 'x' }),
      );

      const params = mockHttpClient.get.mock.calls[0][1]?.params as HttpParams;
      expect(params.has('fields')).toBe(false);
      expect(params.has('sort')).toBe(false);
      expect(params.has('ascending')).toBe(false);
    });
  });

  describe('getEffectiveFields', () => {
    const resourcesUrl = 'https://os.example/search/resources';

    it('calls the resources endpoint with Bearer token and returns the intersection over all three field lists', async () => {
      mockHttpClient.get.mockReturnValue(
        of({
          resources: [
            {
              resource: 'testkinds',
              defaultFields: ['metadata.name'],
              filterableFields: ['spec.type'],
              semanticFields: ['spec.description'],
            },
          ],
        }),
      );

      const result = await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', [
          'metadata.name',
          'spec.type',
          'spec.description',
          'spec.other',
        ]),
      );

      expect(mockHttpClient.get).toHaveBeenCalledWith(resourcesUrl, {
        headers: { Authorization: 'Bearer tkn' },
      });
      expect(result).toEqual([
        'metadata.name',
        'spec.type',
        'spec.description',
      ]);
    });

    it('strips a trailing slash from the openSearchApiUrl before appending /resources', async () => {
      mockHttpClient.get.mockReturnValue(
        of({
          resources: [
            { resource: 'testkinds', defaultFields: ['metadata.name'] },
          ],
        }),
      );
      const ctx = {
        ...baseContext,
        portalContext: {
          ...baseContext.portalContext,
          openSearchApiUrl: 'https://os.example/search/',
        },
      };

      await firstValueFrom(
        service.getEffectiveFields(ctx, 'testkinds', ['metadata.name']),
      );

      expect(mockHttpClient.get).toHaveBeenCalledWith(
        resourcesUrl,
        expect.any(Object),
      );
    });

    it('returns [] when the resource is not listed in the index response', async () => {
      mockHttpClient.get.mockReturnValue(
        of({
          resources: [{ resource: 'other', defaultFields: ['metadata.name'] }],
        }),
      );

      const result = await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', ['metadata.name']),
      );

      expect(result).toEqual([]);
    });

    it('returns [] on HTTP error and a later call issues a new request (error not cached)', async () => {
      mockHttpClient.get
        .mockReturnValueOnce(throwError(() => new Error('network error')))
        .mockReturnValue(
          of({
            resources: [
              { resource: 'testkinds', defaultFields: ['metadata.name'] },
            ],
          }),
        );

      const result1 = await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', ['metadata.name']),
      );
      expect(result1).toEqual([]);

      const result2 = await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', ['metadata.name']),
      );
      expect(result2).toEqual(['metadata.name']);
      expect(mockHttpClient.get).toHaveBeenCalledTimes(2);
    });

    it('two calls to the same base URL share one HTTP request (cached)', async () => {
      mockHttpClient.get.mockReturnValue(
        of({
          resources: [
            { resource: 'testkinds', defaultFields: ['metadata.name'] },
          ],
        }),
      );

      await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', ['metadata.name']),
      );
      await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', ['metadata.name']),
      );

      expect(mockHttpClient.get).toHaveBeenCalledTimes(1);
    });

    it('issues a separate request for another organization with the same base URL', async () => {
      mockHttpClient.get.mockReturnValue(
        of({
          resources: [
            { resource: 'testkinds', defaultFields: ['metadata.name'] },
          ],
        }),
      );

      await firstValueFrom(
        service.getEffectiveFields(
          { ...baseContext, organization: 'org-a' },
          'testkinds',
          ['metadata.name'],
        ),
      );
      await firstValueFrom(
        service.getEffectiveFields(
          { ...baseContext, organization: 'org-b' },
          'testkinds',
          ['metadata.name'],
        ),
      );

      expect(mockHttpClient.get).toHaveBeenCalledTimes(2);
    });

    it('returns [] without an HTTP request when resource, candidates, or openSearchApiUrl is missing', async () => {
      const ctxNoUrl = {
        ...baseContext,
        portalContext: { crdGatewayApiUrl: 'x' },
      } as ResourceNodeContext;

      const r1 = await firstValueFrom(
        service.getEffectiveFields(baseContext, undefined, ['metadata.name']),
      );
      const r2 = await firstValueFrom(
        service.getEffectiveFields(baseContext, 'testkinds', []),
      );
      const r3 = await firstValueFrom(
        service.getEffectiveFields(ctxNoUrl, 'testkinds', ['metadata.name']),
      );

      expect(r1).toEqual([]);
      expect(r2).toEqual([]);
      expect(r3).toEqual([]);
      expect(mockHttpClient.get).not.toHaveBeenCalled();
    });
  });
});
