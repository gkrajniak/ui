import { ENV } from './env.token';
import { MockGraphqlService } from './mock-graphql.service';
import { Injectable, inject } from '@angular/core';
import { gql } from '@apollo/client/core';
import {
  CardData,
  DashboardCardSpec,
  Resource,
  ResourceNodeContext,
} from 'models/index';
import { Observable, catchError, map, of, startWith } from 'rxjs';
import { ApolloFactory } from 'services/resource/apollo-factory';

@Injectable({
  providedIn: 'root',
})
export class CardDataService {
  private apolloFactory = inject(ApolloFactory);
  private mockGraphql = inject(MockGraphqlService);
  private env = inject(ENV);

  fetchCardData(
    spec: DashboardCardSpec,
    context: ResourceNodeContext,
  ): Observable<CardData> {
    if (this.env.mockGraphql && spec.resource) {
      return this.fetchMock(spec);
    }
    return this.fetchLive(spec, context);
  }

  private fetchMock(spec: DashboardCardSpec): Observable<CardData> {
    return this.mockGraphql.queryResources(spec.resource!).pipe(
      map((resources) => ({
        resources,
        loading: false,
        error: null,
        lastUpdated: new Date(),
      })),
      startWith({ resources: [], loading: true, error: null }),
      catchError((err) =>
        of({
          resources: [],
          loading: false,
          error: String(err),
          lastUpdated: new Date(),
        }),
      ),
    );
  }

  private fetchLive(
    spec: DashboardCardSpec,
    context: ResourceNodeContext,
  ): Observable<CardData> {
    if (!spec.dataQuery) {
      return of({
        resources: [],
        loading: false,
        error: 'No dataQuery configured',
      });
    }

    const apollo = this.apolloFactory.apollo(context);
    return apollo
      .query<Record<string, unknown>>({
        query: gql`
          ${spec.dataQuery}
        `,
      })
      .pipe(
        map((result) => ({
          resources: this.extractItems(result.data ?? {}),
          loading: false,
          error: null,
          lastUpdated: new Date(),
        })),
        startWith({ resources: [], loading: true, error: null }),
        catchError((err) =>
          of({
            resources: [],
            loading: false,
            error: String(err),
            lastUpdated: new Date(),
          }),
        ),
      );
  }

  private extractItems(data: Record<string, unknown> | null): Resource[] {
    if (!data) return [];
    return this.findItems(data, 5);
  }

  /** Recursively walk the response tree to find the first `items` array. */
  private findItems(obj: Record<string, unknown>, depth: number): Resource[] {
    if (depth <= 0 || !obj || typeof obj !== 'object') return [];
    if (Array.isArray(obj['items'])) return obj['items'] as Resource[];
    for (const value of Object.values(obj)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const found = this.findItems(
          value as Record<string, unknown>,
          depth - 1,
        );
        if (found.length > 0) return found;
      }
    }
    return [];
  }
}
