import {
  ReadResources,
  ReadResourcesPagination,
  ReadResourcesParams,
  ReadResourcesResult,
  ReadResourcesSubscriptionResult,
} from '../read-resources/read-resources';
import { ApolloFactory } from './apollo-factory';
import { ResourceNodeContext } from './resource-node-context';
import { Injectable, inject } from '@angular/core';
import { LuigiCoreService } from '@openmfp/portal-ui-lib';
import {
  ALL_NAMESPACE,
  Resource,
  ResourceDefinition,
  ResourceListResult,
  ResourcePagination,
  ResourceSubscriptionResult,
} from '@platform-mesh/portal-ui-lib/models';
import {
  buildGraphQLInputTypeName,
  buildResourcePath,
  getResourceValueByJsonPath,
  getValueByPath,
  isNamespacedResource,
  stripTypename,
} from '@platform-mesh/portal-ui-lib/utils';
import { Apollo, gql } from 'apollo-angular';
import type {
  Fields,
  NestedField,
  QueryBuilderOptions,
  VariableOptions,
} from 'gql-query-builder';
import * as gqlBuilder from 'gql-query-builder';
import { Observable, throwError } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

export interface ResourceRequestParams {
  entity: string;
  version: string;
  apiGroup?: string;
}

export interface ListOptions {
  readFromParentKcpPath?: boolean;
  pagination?: ResourcePagination;
  variables?: VariableOptions;
}

@Injectable({
  providedIn: 'root',
})
export class ResourceService {
  private apolloFactory = inject(ApolloFactory);
  private luigiCoreService = inject(LuigiCoreService);

  read(
    resourceId: string,
    params: ResourceRequestParams,
    fieldsOrRawQuery: Fields | string,
    nodeContext: ResourceNodeContext,
    readFromParentKcpPath = true,
  ): Observable<Resource> {
    const isNamespaced = isNamespacedResource(nodeContext);
    const namespace = this.getNamespace(nodeContext);

    const query = this.parseGQLQuery(
      this.resolveReadQuery(
        params,
        fieldsOrRawQuery,
        resourceId,
        isNamespaced ? namespace : undefined,
      ),
    );

    return this.apolloFactory
      .apollo(nodeContext, readFromParentKcpPath)
      .query<Record<string, unknown>>({
        query,
        variables: {
          name: resourceId,
          ...(isNamespaced && {
            namespace: namespace,
          }),
        },
      })
      .pipe(
        map(
          (res) =>
            getValueByPath<Record<string, unknown>, Resource>(
              res.data as Record<string, unknown>,
              buildResourcePath(params, '.'),
            ) as Resource,
        ),
      );
  }

  private resolveReadQuery(
    params: ResourceRequestParams,
    fieldsOrRawQuery: Fields | string,
    resourceId: string,
    namespace: string | undefined,
  ) {
    if (fieldsOrRawQuery instanceof Array) {
      const { entity, version, apiGroup } = params;
      const queryFields = [
        {
          operation: entity,
          variables: {
            name: { value: resourceId, type: 'String!' },
            ...(namespace && {
              namespace: { value: namespace, type: 'String' },
            }),
          },
          fields: fieldsOrRawQuery,
        },
      ];

      const queryOptions = this.calcQueryOptions(queryFields, [
        { operation: apiGroup },
        { operation: version },
      ]);
      return gqlBuilder.query(queryOptions).query;
    } else {
      return fieldsOrRawQuery;
    }
  }

  list(
    operation: string,
    fields: Fields,
    nodeContext: ResourceNodeContext,
    options?: ListOptions,
  ): Observable<ResourceListResult>;
  list(
    operation: string,
    rawQuery: string,
    nodeContext: ResourceNodeContext,
    options?: ListOptions,
  ): Observable<unknown>;
  list(
    operation: string,
    fieldsOrRawQuery: Fields | string,
    nodeContext: ResourceNodeContext,
    options?: ListOptions,
  ): Observable<ResourceListResult | unknown>;
  list(
    operation: string,
    fieldsOrRawQuery: Fields | string,
    nodeContext: ResourceNodeContext,
    options: ListOptions = {},
  ): Observable<ResourceListResult | unknown> {
    const {
      readFromParentKcpPath = false,
      pagination,
      variables: extraVariables,
    } = options;

    const isNamespaced = isNamespacedResource(nodeContext);
    const variables = {
      ...(isNamespaced && {
        namespace: { type: 'String', value: this.getNamespace(nodeContext) },
      }),
      ...(pagination?.limit && {
        limit: { type: 'Int', value: pagination?.limit },
      }),
      ...(pagination?.continue && {
        continue: { type: 'String', value: pagination?.continue },
      }),
      ...extraVariables,
    };

    const resourceDefinition = nodeContext.resourceDefinition;
    if (!resourceDefinition) {
      return throwError(() => new Error('Resource definition is required'));
    }

    return fieldsOrRawQuery instanceof Array
      ? this.listWithFields(
          resourceDefinition,
          fieldsOrRawQuery,
          nodeContext,
          readFromParentKcpPath,
          variables,
        )
      : this.listWithRawQuery(
          operation,
          fieldsOrRawQuery,
          nodeContext,
          readFromParentKcpPath,
          variables,
        );
  }

  private getResourceReadyStatus(
    resource: Resource,
    nodeContext: ResourceNodeContext,
  ): boolean | undefined {
    const readyCondition = nodeContext.resourceDefinition?.readyCondition;
    if (readyCondition) {
      return getResourceValueByJsonPath(resource, readyCondition) as
        boolean | undefined;
    }

    return true;
  }

  private listWithFields(
    resourceDefinition: ResourceDefinition,
    fields: Fields,
    nodeContext: ResourceNodeContext,
    readFromParentKcpPath: boolean,
    variables: VariableOptions,
  ): Observable<ResourceListResult> {
    const { apiGroup, entityCollection, version } = resourceDefinition;
    const queryFields = [
      {
        operation: entityCollection,
        variables,
        fields: [
          'resourceVersion',
          'remainingItemCount',
          'continue',
          { items: fields },
        ],
      },
    ];
    const queryOptions = this.calcQueryOptions(queryFields, [
      { operation: apiGroup },
      { operation: version },
    ]);
    const listQuery = gqlBuilder.query(queryOptions);
    const query = this.parseGQLQuery(listQuery.query);

    return this.apolloFactory
      .apollo(nodeContext, readFromParentKcpPath)
      .query<Record<string, unknown>>({
        query,
        variables: listQuery.variables,
      })
      .pipe(
        map((res): ResourceListResult => {
          const resourceListResult = getValueByPath<
            Record<string, unknown>,
            ResourceListResult
          >(
            res.data as Record<string, unknown>,
            buildResourcePath(
              { apiGroup, version, entity: entityCollection },
              '.',
            ),
          );
          if (!resourceListResult) {
            throw new Error('Resource list result not found');
          }

          return resourceListResult;
        }),
        map((resourceListResult) => {
          const processedResult: Resource[] = resourceListResult.items
            .map((resource) => ({
              ...resource,
              ready: this.getResourceReadyStatus(resource, nodeContext),
            }))
            .map((r) => ({
              ...r,
              id: this.getResourceId(r),
              isAvailable: this.isAvailable(
                r,
                resourceDefinition.availableWhenNotReady,
              ),
              accessibleName: this.getAccessibleName(r),
            }));
          return { ...resourceListResult, items: processedResult };
        }),
      );
  }

  private getResourceId(resource: Resource) {
    return `${resource.metadata.name}${resource.metadata.namespace ? '_' + resource.metadata.namespace : ''}`;
  }

  isAvailable(item: Resource, availableWhenNotReady = false) {
    return (
      (!!item.ready || availableWhenNotReady) &&
      !item.metadata?.deletionTimestamp
    );
  }

  getAccessibleName(item: Resource): string | undefined {
    if (item.metadata?.deletionTimestamp) {
      return 'Resource is pending deletion';
    } else if (!item.ready) {
      return 'Resource is not ready';
    }

    return undefined;
  }

  private listWithRawQuery(
    operation: string,
    rawQuery: string,
    nodeContext: ResourceNodeContext,
    readFromParentKcpPath: boolean,
    variables: VariableOptions,
  ): Observable<unknown> {
    const query = this.parseGQLQuery(rawQuery);
    return this.apolloFactory
      .apollo(nodeContext, readFromParentKcpPath)
      .query<Record<string, unknown>>({
        query,
        variables: this.normalizeGqlBuilderVariables(variables),
      })
      .pipe(
        map(
          (res) =>
            getValueByPath(res.data as Record<string, unknown>, operation) ??
            [],
        ),
      );
  }

  resourceChangeSubscription(
    operation: string,
    fields: Fields,
    nodeContext: ResourceNodeContext,
    resourceVersion: string,
    readFromParentKcpPath: boolean,
  ): Observable<ResourceSubscriptionResult | undefined> {
    const isNamespaced = isNamespacedResource(nodeContext);
    const variables = {
      ...(isNamespaced && {
        namespace: { type: 'String', value: this.getNamespace(nodeContext) },
      }),
    };
    const lowerCaseOperation = operation.toLowerCase();

    const subscriptionQuery = gqlBuilder.subscription({
      operation: lowerCaseOperation,
      fields: ['type', { object: fields }],
      variables: {
        ...variables,
        resourceVersion: {
          type: 'String',
          value: resourceVersion,
        },
      },
    });

    const query = this.parseGQLQuery(subscriptionQuery.query);

    return this.apolloFactory
      .apollo(nodeContext, readFromParentKcpPath)
      .subscribe<Record<string, unknown>>({
        query,
        variables: subscriptionQuery.variables,
      })
      .pipe(
        map((res): ResourceSubscriptionResult | undefined => {
          const resource = getValueByPath<
            Record<string, unknown>,
            ResourceSubscriptionResult
          >(res.data as Record<string, unknown>, lowerCaseOperation);
          if (resource) {
            resource.object.ready = this.getResourceReadyStatus(
              resource.object,
              nodeContext,
            );
            resource.object.id = this.getResourceId(resource.object);
            resource.object.isAvailable = this.isAvailable(
              resource.object,
              nodeContext.resourceDefinition?.availableWhenNotReady,
            );
            resource.object.accessibleName = this.getAccessibleName(
              resource.object,
            );
          }
          return resource;
        }),
      );
  }

  delete(
    resource: Resource,
    resourceDefinition: ResourceDefinition,
    nodeContext: ResourceNodeContext,
    readFromParentKcpPath = false,
  ) {
    const isNamespaced = isNamespacedResource(nodeContext);
    const { apiGroup, entity, version } = resourceDefinition;
    const fields = [
      {
        operation: `delete${entity}`,
        variables: {
          name: { type: 'String!', value: resource.metadata.name },
          ...(isNamespaced && {
            namespace: {
              type: 'String',
              value: this.getNamespace(nodeContext),
            },
          }),
        },
        fields: [],
      },
    ];
    const queryOptions = this.calcQueryOptions(fields, [
      { operation: apiGroup },
      { operation: version },
    ]);
    const mutation = gqlBuilder.mutation(queryOptions);
    const query = this.parseGQLQuery(mutation.query);

    return this.apolloFactory
      .apollo(nodeContext, readFromParentKcpPath)
      .mutate<void>({
        mutation: query,
        variables: mutation.variables,
      });
  }

  create(
    resource: Resource,
    resourceDefinition: ResourceDefinition,
    nodeContext: ResourceNodeContext,
  ) {
    const isNamespaced = isNamespacedResource(nodeContext);
    const { apiGroup, entity, version } = resourceDefinition;
    const namespace = this.getNamespace(nodeContext, resource);
    const apollo = this.apolloFactory.apollo(nodeContext);

    return this.readInputTypeName(apollo, resourceDefinition).pipe(
      switchMap((inputTypeName) => {
        const mutationFields: Fields = [
          {
            operation: `create${entity}`,
            variables: {
              ...(isNamespaced && {
                namespace: { type: 'String', value: namespace },
              }),
              object: {
                type: `${inputTypeName}!`,
                value: resource,
              },
            },
            fields: ['__typename'],
          },
        ];
        const queryOptions = this.calcQueryOptions(mutationFields, [
          { operation: apiGroup },
          { operation: version },
        ]);
        const mutation = gqlBuilder.mutation(queryOptions);
        const query = this.parseGQLQuery(mutation.query);

        return apollo.mutate({
          mutation: query,
          fetchPolicy: 'no-cache',
          variables: mutation.variables,
        });
      }),
    );
  }

  update(
    resource: Resource,
    resourceDefinition: ResourceDefinition,
    nodeContext: ResourceNodeContext,
    readFromParentKcpPath = false,
    fields: Fields = ['__typename'],
  ) {
    const isNamespaced = isNamespacedResource(nodeContext);
    const { apiGroup, entity, version } = resourceDefinition;
    const namespace = this.getNamespace(nodeContext, resource);

    const cleanResource = stripTypename(resource);
    const apollo = this.apolloFactory.apollo(
      nodeContext,
      readFromParentKcpPath,
    );

    return this.readInputTypeName(apollo, resourceDefinition).pipe(
      switchMap((inputTypeName) => {
        const mutationFields: Fields = [
          {
            operation: `update${entity}`,
            variables: {
              ...(isNamespaced && {
                namespace: { type: 'String', value: namespace },
              }),
              name: { type: 'String!', value: resource.metadata.name },
              object: {
                type: `${inputTypeName}!`,
                value: cleanResource,
              },
            },
            fields: fields,
          },
        ];
        const queryOptions = this.calcQueryOptions(mutationFields, [
          { operation: apiGroup },
          { operation: version },
        ]);
        const mutation = gqlBuilder.mutation(queryOptions);
        const query = this.parseGQLQuery(mutation.query);

        return apollo.mutate<Record<string, unknown>>({
          mutation: query,
          fetchPolicy: 'no-cache',
          variables: mutation.variables,
        });
      }),
      map((res) =>
        getValueByPath<Record<string, unknown>, Resource>(
          res.data as Record<string, unknown>,
          buildResourcePath(
            { apiGroup, entity: `update${entity}`, version },
            '.',
          ),
        ),
      ),
    );
  }

  /**
   * Reads the `__typename` of the query type that holds the resource, e.g.
   * `{ network_api_foo_bar { v1alpha1 { __typename } } }`, and derives the
   * mutation input type name from it. The gateway generates the schema, so
   * its type names are the only source of truth.
   */
  private readInputTypeName(
    apollo: Apollo,
    resourceDefinition: ResourceDefinition,
  ): Observable<string> {
    const { apiGroup, entity, version } = resourceDefinition;
    const selection = [apiGroup, version]
      .filter((field): field is string => !!field)
      .reduceRight((inner, field) => `${field} { ${inner} }`, '__typename');

    return apollo
      .query<Record<string, unknown>>({
        query: this.parseGQLQuery(`query { ${selection} }`),
      })
      .pipe(
        map((res) =>
          buildGraphQLInputTypeName(
            getValueByPath<Record<string, unknown>, string>(
              res.data as Record<string, unknown>,
              buildResourcePath(
                { apiGroup, entity: '__typename', version },
                '.',
              ),
            ),
            entity,
          ),
        ),
      );
  }

  getNamespace(
    nodeContext: ResourceNodeContext,
    resource?: Resource,
  ): string | undefined {
    // namespaceId can carry the '-all-' sentinel when the portal forwards the
    // namespace selection; it is never a real namespace, so fall through.
    if (nodeContext.namespaceId && nodeContext.namespaceId !== ALL_NAMESPACE) {
      return nodeContext.namespaceId;
    }

    if (resource?.metadata?.namespace) {
      return resource.metadata.namespace;
    }

    const namespace = this.luigiCoreService
      .routing()
      .getSearchParams().namespace;

    if (namespace) {
      return namespace === ALL_NAMESPACE ? undefined : namespace;
    }

    return undefined;
  }

  private normalizeGqlBuilderVariables(
    variables: VariableOptions,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(variables).map(([key, value]) => [key, value.value]),
    );
  }

  private calcQueryOptions(
    innerFields: Fields,
    wrappers: Partial<Omit<QueryBuilderOptions, 'fields'>>[],
  ): QueryBuilderOptions {
    const filteredWrappers = wrappers.filter(
      (wrapper): wrapper is Omit<QueryBuilderOptions, 'fields'> =>
        !!wrapper?.operation,
    );

    if (filteredWrappers.length === 0) {
      const completeQuery = innerFields.pop() as NestedField;
      if (completeQuery && completeQuery.operation && completeQuery.fields) {
        return completeQuery;
      }

      throw new Error('At least one wrapper or inner fields is required');
    }

    let fields = innerFields;
    let nextWrapper = filteredWrappers.pop() as Omit<
      QueryBuilderOptions,
      'fields'
    >;

    filteredWrappers.forEach((wrapper) => {
      fields = [
        {
          operation: nextWrapper.operation,
          fields: innerFields,
          variables: nextWrapper.variables,
        },
      ];
      nextWrapper = wrapper;
    });

    return {
      operation: nextWrapper.operation,
      fields,
      variables: nextWrapper.variables,
    };
  }

  private parseGQLQuery(query: string) {
    try {
      return gql`
        ${query}
      `;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.luigiCoreService.showAlert({
        text: `Could not parse gql query: <br/><br/> ${query} <br/><br/> ${message}`,
        type: 'error',
      });
      throw error;
    }
  }

  /**
   * Returns a {@link ReadResources}-shaped adapter over this service so that
   * consumers can swap implementations behind a feature toggle without depending
   * on the GraphQL-specific signatures of `list` / `resourceChangeSubscription`.
   */
  asReadResources(): ReadResources {
    return {
      list: (
        nodeContext: ResourceNodeContext,
        pagination: ReadResourcesPagination,
        params: ReadResourcesParams,
      ): Observable<ReadResourcesResult> => {
        const operation =
          params.operation ??
          nodeContext.resourceDefinition?.entityCollection ??
          '';
        const fields =
          params.fields ??
          nodeContext.resourceDefinition?.ui?.listView?.fields ??
          [];
        const resourcePagination: ResourcePagination = {
          limit: pagination.limit,
          continue: pagination.cursor,
        };

        return this.list(operation, fields, nodeContext, {
          readFromParentKcpPath: params.readFromParentKcpPath ?? false,
          pagination: resourcePagination,
        }).pipe(
          map((value): ReadResourcesResult => {
            const result = value as ResourceListResult | undefined;
            return {
              items: result?.items ?? [],
              nextCursor: result?.continue,
              remainingItemCount: result?.remainingItemCount,
              resourceVersion: result?.resourceVersion,
            };
          }),
        );
      },
      subscribe: (
        nodeContext: ResourceNodeContext,
        params: ReadResourcesParams & { resourceVersion?: string },
      ): Observable<ReadResourcesSubscriptionResult | undefined> => {
        const operation =
          nodeContext.resourceDefinition?.entityCollection ?? '';
        const fields = Array.isArray(params.fields)
          ? params.fields
          : (nodeContext.resourceDefinition?.ui?.listView?.fields ?? []);

        return this.resourceChangeSubscription(
          operation,
          fields,
          nodeContext,
          params.resourceVersion ?? '',
          params.readFromParentKcpPath ?? false,
        );
      },
    };
  }
}
