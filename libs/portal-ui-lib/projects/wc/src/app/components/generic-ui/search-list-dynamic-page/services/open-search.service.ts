import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { GenericResource, TableSortState } from '@openmfp/ngx';
import {
  ReadResources,
  ReadResourcesPagination,
  ReadResourcesParams,
  ReadResourcesResult,
  ReadResourcesSubscriptionResult,
  ResourceNodeContext,
} from '@platform-mesh/portal-ui-lib/services';
import { EMPTY, Observable, of, throwError } from 'rxjs';
import { catchError, map, shareReplay, tap } from 'rxjs/operators';

export interface OpenSearchRequest {
  q: string; // (required): free-text query
  resource?: string; // (optional): plural resource name; if omitted, searches across all resources
  limit?: number; // (optional): default 20, max 100
  cursor?: string; // (optional): opaque pagination cursor
  page?: number; // (optional): 1-based page number for page-based pagination
  filters?: Record<string, string>; // (optional, repeatable): exact-match filters, sent as `filter.<field>=<value>`; requires `resource`
  fields?: string[]; // (optional): fields the query searches in; sent as `fields=a,b,c`; must be index fields (default, filterable, or semantic)
  sort?: TableSortState; // (optional): sort by field; sent as `sort=<property>&ascending=<true|false>`
}

interface IndexedResource {
  resource: string;
  defaultFields?: string[];
  filterableFields?: string[];
  semanticFields?: string[];
}

export interface OpenSearchResult {
  results: OpenSearchResource[];
  source: string;
  nextCursor: string;
  totalCount?: number;
}

export interface OpenSearchResourceSource extends Record<string, unknown> {
  default_fields: Record<string, unknown>;
  filterable_fields: Record<string, unknown>;
  semantic_fields: Record<string, unknown>;
  custom_fields?: Record<string, unknown>;
}

export interface OpenSearchResource extends GenericResource {
  id: string;
  score: number;
  kind: string;
  name: string;
  namespace: string;
  apiGroup: string;
  apiVersion: string;
  workspacePath: string;
  clusterName: string;
  organizationId: string;
  organizationName: string;
  accountId: string;
  accountName: string;
  source: OpenSearchResourceSource;
}

@Injectable({ providedIn: 'root' })
export class OpenSearchService {
  private httpClient = inject(HttpClient);

  private indexedResourcesCache = new Map<
    string,
    Observable<IndexedResource[]>
  >();

  /**
   * Fetches `<openSearchApiUrl>/resources` and returns an observable of all
   * index entries for the given URL. The response depends on the organization,
   * so it is cached per base URL and organization using `shareReplay(1)`. On error the cache entry is removed so the next call
   * retries the HTTP request rather than replaying the error.
   */
  private fetchIndexedResources(
    openSearchApiUrl: string,
    organization: string | undefined,
    token: string | undefined,
  ): Observable<IndexedResource[]> {
    const baseUrl = openSearchApiUrl.replace(/\/$/, '');
    const cacheKey = `${baseUrl}|${organization ?? ''}`;
    const cached = this.indexedResourcesCache.get(cacheKey);
    if (cached) return cached;

    const obs$ = this.httpClient
      .get<{ resources: IndexedResource[] }>(`${baseUrl}/resources`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .pipe(
        map((r) => r.resources ?? []),
        tap({ error: () => this.indexedResourcesCache.delete(cacheKey) }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    this.indexedResourcesCache.set(cacheKey, obs$);
    return obs$;
  }

  /**
   * Returns the intersection of `candidates` with the index fields
   * (defaultFields ∪ filterableFields ∪ semanticFields) for `resource`. If
   * `resource` is absent, `openSearchApiUrl` is missing, `candidates` is empty,
   * the resource is not found in the response, or the request fails, an empty
   * array is returned — the caller must then omit the `fields` param entirely
   * so search falls back to all default fields.
   */
  getEffectiveFields(
    nodeContext: ResourceNodeContext,
    resource: string | undefined,
    candidates: string[],
  ): Observable<string[]> {
    if (!resource || !candidates.length) return of([]);

    const openSearchApiUrl = nodeContext.portalContext.openSearchApiUrl;
    if (!openSearchApiUrl) return of([]);

    return this.fetchIndexedResources(
      openSearchApiUrl,
      nodeContext.organization,
      nodeContext.token,
    ).pipe(
      map((entries) => {
        const entry = entries.find((e) => e.resource === resource);
        if (!entry) return [];
        const indexFields = new Set([
          ...(entry.defaultFields ?? []),
          ...(entry.filterableFields ?? []),
          ...(entry.semanticFields ?? []),
        ]);
        return candidates.filter((p) => indexFields.has(p));
      }),
      catchError(() => of([] as string[])),
    );
  }

  listResources = (
    nodeContext: ResourceNodeContext,
    request: OpenSearchRequest,
  ): Observable<OpenSearchResult> => {
    const openSearchApiUrl = nodeContext.portalContext.openSearchApiUrl;

    if (!openSearchApiUrl) {
      return throwError(
        () =>
          new Error(
            'OPENMFP_PORTAL_CONTEXT_OPEN_SEARCH_API_URL env variable is missing!',
          ),
      );
    }

    return this.httpClient
      .get<OpenSearchResult>(openSearchApiUrl, {
        headers: {
          Authorization: `Bearer ${nodeContext.token}`,
        },
        params: this.buildParams(request),
      })
      .pipe(
        map((response) => ({
          ...response,
          results: response.results.map((r) => ({
            ...r,
            ...this.expandDotNotation({
              ...r.source.default_fields,
              ...r.source.filterable_fields,
              ...r.source.semantic_fields,
              ...r.source.custom_fields,
            }),
          })),
        })),
      );
  };

  private buildParams(request: OpenSearchRequest): HttpParams {
    let params = new HttpParams().set('q', request.q);

    if (request.limit !== undefined) {
      params = params.set('limit', request.limit.toString());
    }

    if (request.cursor !== undefined) {
      params = params.set('cursor', request.cursor);
    }

    if (request.page !== undefined) {
      params = params.set('page', request.page.toString());
    }

    if (request.resource !== undefined) {
      params = params.set('resource', request.resource);
    }

    for (const [field, value] of Object.entries(request.filters ?? {})) {
      params = params.set(`filter.${field}`, value);
    }

    if (request.fields?.length) {
      params = params.set('fields', request.fields.join(','));
    }

    if (request.sort) {
      params = params
        .set('sort', request.sort.property)
        .set('ascending', String(request.sort.ascending));
    }

    return params;
  }

  /**
   * Returns a {@link ReadResources}-shaped adapter over this service so it can
   * be swapped for ResourceService behind a feature toggle. OpenSearch has no
   * subscription channel, so `subscribe` returns an EMPTY observable.
   *
   * The caller passes `params.filter` in the shape `"<field>=<value>"` (the
   * shape produced by {@link OpenSearchResourceTableCard.list}). We forward it
   * as the search API's native `filter.<field>=<value>` query param — for
   * example, `{ q: 'oprt', filter: 'metadata.namespace=default' }` becomes
   * `q=oprt&filter.metadata.namespace=default` on the wire. Per the API,
   * `filter.<field>` requires `resource` to be set.
   */
  asReadResources(): ReadResources {
    return {
      list: (
        nodeContext: ResourceNodeContext,
        pagination: ReadResourcesPagination,
        params: ReadResourcesParams,
      ): Observable<ReadResourcesResult> => {
        const request: OpenSearchRequest = {
          q: params.q || '*',
          resource:
            params.resource ?? nodeContext.resourceDefinition?.entityCollection,
          limit: pagination.limit,
          cursor: pagination.cursor,
          page: pagination.page,
          filters: this.parseFilter(params.filter),
        };

        return this.listResources(nodeContext, request).pipe(
          map((result): ReadResourcesResult => ({
            items: result?.results ?? [],
            nextCursor: result?.nextCursor,
          })),
        );
      },
      subscribe: (): Observable<ReadResourcesSubscriptionResult | undefined> =>
        EMPTY,
    };
  }

  /**
   * Parses the `"<field>=<value>"` filter string used across the read-resources
   * contract into a `{ field: value }` map suitable for `filter.<field>=<value>`
   * query params. Returns an empty object for absent or malformed input (no `=`,
   * empty field, or empty value).
   */
  private parseFilter(filter: string | undefined): Record<string, string> {
    if (!filter) return {};

    const eq = filter.indexOf('=');
    if (eq <= 0 || eq === filter.length - 1) return {};

    return { [filter.slice(0, eq)]: filter.slice(eq + 1) };
  }

  private expandDotNotation(
    fields: Record<string, unknown>,
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      const parts = key.split('.');
      let node = result;
      for (let i = 0; i < parts.length - 1; i++) {
        if (
          node[parts[i]] === undefined ||
          typeof node[parts[i]] !== 'object'
        ) {
          node[parts[i]] = {};
        }
        node = node[parts[i]] as Record<string, unknown>;
      }
      const field = parts[parts.length - 1];
      node[field] =
        value !== null && typeof value === 'object' && !Array.isArray(value)
          ? { ...(node[field] as Record<string, unknown>), ...value }
          : value;
    }
    return result;
  }
}
