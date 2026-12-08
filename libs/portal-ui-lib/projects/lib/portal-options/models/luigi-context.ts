import { NodeContext } from '@openmfp/portal-ui-lib';
import {
  Permission,
  ResourceDefinition,
} from '@platform-mesh/portal-ui-lib/models';

export interface PortalContext extends Record<string, unknown> {
  crdGatewayApiUrl: string;
}

interface PortalEntityContext {
  account: {
    id: string;
  };
}

export interface PortalNodeContext extends NodeContext {
  portalContext: PortalContext;
  organizationId?: string;
  kcpCA?: string;
  kcpPath?: string;
  accountPath?: string;
  translationTable?: Record<string, unknown>;
  namespaceId?: string;
  namespaces?: string[];
  entityErrorCode?: number;
  entityName?: string;
  entityKind?: string;
  entityId?: string;
  entityContext?: PortalEntityContext;
  resourceDefinition?: ResourceDefinition;
  nodesPermissions?: Permission[];
  portalPermissions?: Record<string, string[]>;
}
