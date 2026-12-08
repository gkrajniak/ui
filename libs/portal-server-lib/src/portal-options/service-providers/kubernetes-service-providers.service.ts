import { K8sRequestContext, K8sResourceDescriptor } from '../models/k8s.js';
import { RequestContext } from '../pm-request-context-provider.js';
import { KcpKubernetesService } from '../services/kcp-k8s.service.js';
import { PermissionsProxyService } from '../services/permissions/permissions-proxy.service.js';
import { processContentConfigurationForAccountHierarchy } from '../utils/account-hierarchy-resolver.js';
import { normalizePortalWebComponentModules } from '../utils/portal-web-component-modules.js';
import { ContentConfigurationResponse } from './models/contentconfigurations.js';
import { welcomeNodeConfig } from './models/welcome-node-config.js';
import { Injectable } from '@nestjs/common';
import {
  ContentConfiguration,
  ServiceProviderResponse,
  ServiceProviderService,
} from '@openmfp/portal-server-lib';

@Injectable()
export class KubernetesServiceProvidersService implements ServiceProviderService {
  constructor(
    private kcpKubernetesService: KcpKubernetesService,
    private permissionsProxyService: PermissionsProxyService,
  ) {}

  async getServiceProviders(
    token: string,
    entities: string[],
    context: RequestContext,
  ): Promise<ServiceProviderResponse> {
    // Validate required parameters
    if (!token) {
      throw new Error('Token is required');
    }

    if (!context.isSubDomain) {
      return welcomeNodeConfig;
    }

    if (!context?.organization) {
      throw new Error('Context with organization is required');
    }

    const response = await this.listContentConfigurationsForEntity(
      token,
      context as K8sRequestContext,
    );

    if (!response.items) {
      return {
        rawServiceProviders: [],
      };
    }

    const responseItems = response.items as ContentConfigurationResponse[];

    const contentConfigurations = responseItems
      .filter(
        (
          item,
        ): item is ContentConfigurationResponse & {
          status: { configurationResult: string };
        } => !!item.status.configurationResult,
      )
      .map((item) => {
        const contentConfiguration = JSON.parse(
          item.status.configurationResult,
        ) as ContentConfiguration;
        if (!contentConfiguration.url) {
          contentConfiguration.url = item.spec.remoteConfiguration?.url;
        }

        processContentConfigurationForAccountHierarchy(
          contentConfiguration,
          context,
        );
        normalizePortalWebComponentModules(contentConfiguration);

        return contentConfiguration;
      });

    const accountPath =
      context?.accountPath ?? context?.['core_platform-mesh_io_account'] ?? '';
    const nodesPermissions =
      await this.permissionsProxyService.resolvePermissions(
        token,
        context.organization,
        accountPath,
        contentConfigurations,
      );

    return {
      rawServiceProviders: [
        {
          name: 'platform-mesh-system',
          displayName: '',
          creationTimestamp: '',
          contentConfiguration: contentConfigurations,
          nodeContext: { nodesPermissions },
        },
      ],
    };
  }

  private async listContentConfigurationsForEntity(
    token: string,
    context: K8sRequestContext,
  ) {
    const gvr: K8sResourceDescriptor = {
      group: 'ui.platform-mesh.io',
      version: 'v1alpha1',
      plural: 'contentconfigurations',
    };

    try {
      return await this.kcpKubernetesService.listClusterCustomObjectInKcpVirtualWorkspace(
        gvr,
        context,
        token,
      );
    } catch (error) {
      console.error(error);

      const { code, statusCode } = error as {
        code?: number;
        statusCode?: number;
      };
      if (code == 429 || statusCode == 429) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return await this.kcpKubernetesService.listClusterCustomObjectInKcpVirtualWorkspace(
          gvr,
          context,
          token,
        );
      }
    }

    return {};
  }
}
