import { K8sRequestContext, K8sResourceDescriptor } from '../models/k8s.js';
import { buildWorkspacePath } from '../utils/build-workspace-path.util.js';
import { getOrganization } from '../utils/domain.js';
import {
  CoreV1Api,
  CustomObjectsApi,
  KubeConfig,
} from '@kubernetes/client-node';
import { PromiseMiddlewareWrapper } from '@kubernetes/client-node/dist/gen/middleware.js';
import { Injectable, Logger } from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class KcpKubernetesService {
  private logger: Logger = new Logger(KcpKubernetesService.name);

  private readonly kubeConfigKcp = process.env.KUBECONFIG_KCP ?? '';
  private readonly k8sCustomObjectsApiOIDCUser: CustomObjectsApi;
  private readonly k8sCustomObjectsApi: CustomObjectsApi;
  private readonly k8sCoreV1Api: CoreV1Api;
  private readonly baseUrl: URL;

  constructor() {
    const oidcUserKubeConfig = this.loadOIDCUserKubeConfig();
    this.baseUrl = new URL(
      oidcUserKubeConfig.getCurrentCluster()?.server || '',
    );
    this.k8sCustomObjectsApiOIDCUser =
      oidcUserKubeConfig.makeApiClient(CustomObjectsApi);
    this.k8sCustomObjectsApi =
      this.loadKcpKubeConfig().makeApiClient(CustomObjectsApi);
    this.k8sCoreV1Api = this.loadKcpKubeConfig().makeApiClient(CoreV1Api);
  }

  private loadOIDCUserKubeConfig() {
    const kc = this.loadKcpKubeConfig();
    kc.addUser({
      name: 'oidc',
    });
    kc.addContext({
      name: 'oidc',
      user: 'oidc',
      cluster: kc.getCurrentCluster()?.name || '',
    });
    kc.setCurrentContext('oidc');
    return kc;
  }

  private loadKcpKubeConfig() {
    const kc = new KubeConfig();
    kc.loadFromFile(this.kubeConfigKcp);
    return kc;
  }

  getKcpK8sCustomObjectsApiOIDCUser() {
    return this.k8sCustomObjectsApiOIDCUser;
  }

  getKcpK8sCustomObjectsApi() {
    return this.k8sCustomObjectsApi;
  }

  getKcpK8sCoreV1Api() {
    return this.k8sCoreV1Api;
  }

  getKcpVirtualWorkspaceUrl(organization: string, account?: string) {
    const path = buildWorkspacePath([organization, account]);
    return new URL(
      `${this.baseUrl.origin}/services/contentconfigurations/clusters/${path}`,
    );
  }

  getKcpWorkspaceUrl(
    organization?: string,
    account?: string,
    workspacePath?: string,
  ) {
    const path = workspacePath || buildWorkspacePath([organization, account]);
    return new URL(`${this.baseUrl.origin}/clusters/${path}`);
  }

  getKcpWorkspacePublicUrl(request: Request) {
    const organization = getOrganization(request);
    const account = request.query?.['core_platform-mesh_io_account'];
    const path = buildWorkspacePath([
      organization,
      typeof account === 'string' ? account : undefined,
    ]);

    const kcpUrl = process.env.KCP_URL || '';
    if (kcpUrl) {
      return `${kcpUrl}/clusters/${path}`;
    }

    const baseDomain = process.env.BASE_DOMAINS_DEFAULT;
    const port = this.getAppPort(request);
    return `https://kcp.api.${baseDomain}${port}/clusters/${path}`;
  }

  private getAppPort(request: Request): string {
    const forwardedPort = request.headers['x-forwarded-port'];
    const forwardedPortValue = Array.isArray(forwardedPort)
      ? forwardedPort[0]
      : forwardedPort;
    const requestHostPort = request.headers.host?.split(':')[1];
    const portFromRequest =
      process.env.FRONTEND_PORT || forwardedPortValue || requestHostPort || '';

    const isStandardOrEmptyPort =
      portFromRequest === '80' || portFromRequest === '443' || !portFromRequest;
    return isStandardOrEmptyPort ? '' : `:${portFromRequest}`;
  }

  public async listClusterCustomObject(
    gvr: K8sResourceDescriptor,
    requestContext: K8sRequestContext,
    workspacePath?: string,
  ) {
    return await this.k8sCustomObjectsApi.listClusterCustomObject(gvr, {
      middleware: [
        new PromiseMiddlewareWrapper({
          pre: async (context) => {
            const accountPath =
              requestContext?.accountPath ??
              requestContext?.['core_platform-mesh_io_account'];

            const kcpUrl = this.getKcpWorkspaceUrl(
              requestContext.organization,
              accountPath,
              workspacePath,
            );
            const path = `${kcpUrl}/apis/${gvr.group}/${gvr.version}/${gvr.plural}/${gvr.name}`;
            this.logger.log(`kcp url: ${path}`);
            context.setUrl(path);
            return context;
          },
          post: async (context) => context,
        }),
      ],
    });
  }

  public async listClusterCustomObjectInKcpVirtualWorkspace(
    gvr: K8sResourceDescriptor,
    requestContext: K8sRequestContext,
    token: string,
  ) {
    return await this.k8sCustomObjectsApiOIDCUser.listClusterCustomObject(gvr, {
      middleware: [
        new PromiseMiddlewareWrapper({
          pre: async (context) => {
            const accountPath =
              requestContext?.accountPath ??
              requestContext?.['core_platform-mesh_io_account'];

            const kcpUrl = this.getKcpVirtualWorkspaceUrl(
              requestContext.organization,
              accountPath,
            );
            const path = `${kcpUrl}/apis/${gvr.group}/${gvr.version}/${gvr.plural}`;
            this.logger.log(`kcp url: ${path}`);

            context.setUrl(path);
            context.setHeaderParam('Authorization', `Bearer ${token}`);
            return context;
          },
          post: async (context) => context,
        }),
      ],
    });
  }

  public async getClientSecret(secretName: string) {
    const namespace = 'default';

    try {
      const res = await this.k8sCoreV1Api.readNamespacedSecret(
        {
          namespace,
          name: secretName,
        },
        {
          middleware: [
            new PromiseMiddlewareWrapper({
              pre: async (context) => {
                const kcpUrl = this.getKcpWorkspaceUrl();
                const path = `${kcpUrl}/api/v1/namespaces/${namespace}/secrets/${secretName}`;
                this.logger.log(`kcp url: ${path}`);
                context.setUrl(path);
                return context;
              },
              post: async (context) => context,
            }),
          ],
        },
      );
      const clientSecret = res.data?.['client_secret'];
      if (clientSecret === undefined) {
        throw new Error(`Secret ${secretName} has no client_secret`);
      }
      return Buffer.from(clientSecret, 'base64').toString('utf-8');
    } catch (err) {
      const responseBody = (err as { response?: { body?: unknown } }).response
        ?.body;
      this.logger.error(
        `Failed to fetch secret %s:`,
        secretName,
        responseBody || err,
      );
      throw err;
    }
  }
}
