import { ApolloFactory } from './apollo-factory';
import { queryLoginCluster } from './logical-cluster.queries';
import { ResourceNodeContext } from './resource-node-context';
import { Injectable, inject } from '@angular/core';
import { LogicalCluster } from '@platform-mesh/portal-ui-lib/models';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface LogicalClusterQueryResult {
  core_kcp_io: { v1alpha1: { LogicalCluster: LogicalCluster } };
}

@Injectable({
  providedIn: 'root',
})
export class LogicalClusterService {
  private apolloFactory = inject(ApolloFactory);

  public read(nodeContext: ResourceNodeContext): Observable<LogicalCluster> {
    return this.apolloFactory
      .apollo(nodeContext)
      .query<LogicalClusterQueryResult>({
        query: queryLoginCluster,
      })
      .pipe(
        map(
          (res) =>
            (res.data as LogicalClusterQueryResult).core_kcp_io.v1alpha1
              .LogicalCluster,
        ),
      );
  }
}
