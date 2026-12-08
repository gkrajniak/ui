import { PortalNodeContext } from './luigi-context';
import { type EntityDefinition, LuigiNode } from '@openmfp/portal-ui-lib';

export interface PortalLuigiNode extends LuigiNode {
  defineEntity?: PMEntityDefinition;
  context: PortalNodeContext;
  parent?: PortalLuigiNode;
  keepSelectedForChildren?: boolean;
}

export interface PMEntityDefinition extends EntityDefinition {
  type?: string;
}
