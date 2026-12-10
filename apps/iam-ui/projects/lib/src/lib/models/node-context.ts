import type { DashboardGridSection } from '../components/dashboard/dashboard-grid/models/dashboard-grid-section';
import { PortalContext } from './portal-context';

export interface EntityConfig {
  contextProperty: string;
}

export interface ResourceDefinition {
  group: string;
  kind: string;
  scope: string;
  namespace?: string;
}

export interface NodeContext extends Record<string, unknown> {
  token: string;
  userId: string;
  tenantId: string;
  // organization: string;
  organizationId?: string;
  entityType: string;
  portalBaseUrl: string;
  portalContext: PortalContext;
  serviceProviderConfig: Record<string, string>;
  entityId: string;
  entity: unknown;
  componentId?: string;
  profileUserId?: string;
  analyticsTrackerConfig: AnalyzerTrackingConfig;
  entityName: string;
  kcpPath: string;
  namespaceId: string;
  resourceDefinition: ResourceDefinition;
  dashboard?: {
    sections: DashboardGridSection[];
    sidebar: { title?: string };
  };

  goBackContext?: unknown;
  parentNavigationContexts: string[];
}

export interface AnalyzerTrackingConfig {
  siteUrl?: string;
  jukeboxMatomoContainerId?: string;
  tenantIds?: string[];
}
