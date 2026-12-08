import { PortalLuigiNode } from '../models/luigi-node';
import { PersistentPanelService } from '../persistent-panel/persistent-panel.service';
import {
  CrdGatewayKcpPatchResolver,
  KcpData,
} from './crd-gateway-kcp-patch-resolver.service';
import { NamespacedResourceSelectionService } from './namespaced-resource-selection.service';
import { NodeChangeHookConfigServiceImpl } from './node-change-hook-config.service';
import { TestBed } from '@angular/core/testing';
import { LuigiCoreService, NodeContext } from '@openmfp/portal-ui-lib';
import { ErrorHandlerService } from '@platform-mesh/portal-ui-lib/services';
import { MockedObject } from 'vitest';

describe('NodeChangeHookConfigServiceImpl', () => {
  let service: NodeChangeHookConfigServiceImpl;
  let mockLuigiCoreService: LuigiCoreService;
  let mockCrdGatewayKcpPatchResolver: MockedObject<CrdGatewayKcpPatchResolver>;
  let completeTargetUpdate: ReturnType<typeof vi.fn>;
  let mockPersistentPanelService: Pick<
    PersistentPanelService,
    'beginTargetUpdate'
  >;

  beforeEach(() => {
    mockLuigiCoreService = {
      navigation: vi.fn().mockReturnValue({
        navigate: vi.fn(),
      }),
    } as unknown as LuigiCoreService;

    mockCrdGatewayKcpPatchResolver = {
      resolveCrdGatewayKcpPath: vi.fn(),
    } as unknown as MockedObject<CrdGatewayKcpPatchResolver>;
    completeTargetUpdate = vi.fn();
    mockPersistentPanelService = {
      beginTargetUpdate: vi.fn().mockReturnValue(completeTargetUpdate),
    };

    TestBed.configureTestingModule({
      providers: [
        NodeChangeHookConfigServiceImpl,
        { provide: LuigiCoreService, useValue: mockLuigiCoreService },
        {
          provide: CrdGatewayKcpPatchResolver,
          useValue: mockCrdGatewayKcpPatchResolver,
        },
        {
          provide: PersistentPanelService,
          useValue: mockPersistentPanelService,
        },
      ],
    });

    service = TestBed.inject(NodeChangeHookConfigServiceImpl);
  });

  it('should navigate to initialRoute for a virtual tree root', async () => {
    const prevNode = {} as PortalLuigiNode;
    const nextNode = {
      initialRoute: '/some/path',
      virtualTree: true,
      context: {},
    } as PortalLuigiNode;

    await service.nodeChangeHook(prevNode, nextNode, {} as NodeContext);

    expect(mockLuigiCoreService.navigation().navigate).toHaveBeenCalledWith(
      '/some/path',
    );
    expect(
      mockCrdGatewayKcpPatchResolver.resolveCrdGatewayKcpPath,
    ).toHaveBeenCalledWith(nextNode);
  });

  describe('a node of a failed entity', () => {
    let navigateToErrorPageIfForbidden: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      navigateToErrorPageIfForbidden = vi.spyOn(
        TestBed.inject(ErrorHandlerService),
        'navigateToErrorPageIfForbidden',
      );
    });

    it('leaves a forbidden entity for the error page without processing the node', async () => {
      navigateToErrorPageIfForbidden.mockReturnValue(true);
      const nextNode = {
        initialRoute: '/some/path',
        virtualTree: true,
        context: { entityErrorCode: 403 },
      } as PortalLuigiNode;

      await service.nodeChangeHook(
        {} as PortalLuigiNode,
        nextNode,
        {} as NodeContext,
      );

      expect(navigateToErrorPageIfForbidden).toHaveBeenCalledExactlyOnceWith(
        403,
      );
      expect(mockLuigiCoreService.navigation().navigate).not.toHaveBeenCalled();
      expect(
        mockCrdGatewayKcpPatchResolver.resolveCrdGatewayKcpPath,
      ).not.toHaveBeenCalled();
      expect(
        mockPersistentPanelService.beginTargetUpdate,
      ).not.toHaveBeenCalled();
    });

    it.each([
      ['another error', { entityErrorCode: 404 }, 404],
      ['no error', {}, undefined],
      ['no context', undefined, undefined],
    ])('processes the node with %s', async (_description, context, code) => {
      const nextNode = { context } as PortalLuigiNode;

      await service.nodeChangeHook(
        {} as PortalLuigiNode,
        nextNode,
        {} as NodeContext,
      );

      expect(navigateToErrorPageIfForbidden).toHaveBeenCalledExactlyOnceWith(
        code,
      );
      expect(
        mockCrdGatewayKcpPatchResolver.resolveCrdGatewayKcpPath,
      ).toHaveBeenCalledWith(nextNode);
    });
  });

  it('restores the namespace of the selected resource before resolving the KCP path', async () => {
    const restoreNamespaceSearchParam = vi.spyOn(
      TestBed.inject(NamespacedResourceSelectionService),
      'restoreNamespaceSearchParam',
    );
    mockCrdGatewayKcpPatchResolver.resolveCrdGatewayKcpPath.mockImplementation(
      async () => {
        expect(restoreNamespaceSearchParam).toHaveBeenCalled();
        return {} as KcpData | PromiseLike<KcpData>;
      },
    );
    const nextNode = { context: {} } as PortalLuigiNode;
    const currentContext = { httpbinId: 'bin-1' } as unknown as NodeContext;

    await service.nodeChangeHook(
      {} as PortalLuigiNode,
      nextNode,
      currentContext,
    );

    expect(restoreNamespaceSearchParam).toHaveBeenCalledWith(
      nextNode,
      currentContext,
    );
  });

  describe('persistent provider panel context', () => {
    it('clears stale account scope when navigation returns to the organization', async () => {
      await service.nodeChangeHook(
        { context: { accountId: 'ig-1' } } as unknown as PortalLuigiNode,
        { context: { organization: 'showroom' } } as unknown as PortalLuigiNode,
        { organization: 'showroom' } as unknown as NodeContext,
      );

      expect(completeTargetUpdate).toHaveBeenCalledWith({
        organization: 'showroom',
        portalPermissions: {},
      });
    });

    it('publishes the effective account, namespace, and resource scope', async () => {
      await service.nodeChangeHook(
        {} as PortalLuigiNode,
        {
          context: { navigationContext: 'resource-details' },
        } as unknown as PortalLuigiNode,
        {
          organization: 'showroom',
          accountId: 'ig-1',
          kcpPath: 'root:orgs:showroom:ig-1',
          namespaceId: 'apps',
          entityKind: 'Database',
          entityName: 'sample',
        } as unknown as NodeContext,
      );

      expect(completeTargetUpdate).toHaveBeenCalledWith({
        organization: 'showroom',
        accountId: 'ig-1',
        kcpPath: 'root:orgs:showroom:ig-1',
        namespaceId: 'apps',
        entityKind: 'Database',
        entityName: 'sample',
        navigationContext: 'resource-details',
        portalPermissions: {},
      });
    });

    it('starts updates in navigation order and completes them after KCP resolution', async () => {
      let resolveFirstNavigation!: () => void;
      const firstNavigation = new Promise<void>((resolve) => {
        resolveFirstNavigation = resolve;
      });
      const completeFirstTargetUpdate = vi.fn();
      const completeSecondTargetUpdate = vi.fn();
      vi.mocked(mockPersistentPanelService.beginTargetUpdate)
        .mockReturnValueOnce(completeFirstTargetUpdate)
        .mockReturnValueOnce(completeSecondTargetUpdate);
      mockCrdGatewayKcpPatchResolver.resolveCrdGatewayKcpPath
        .mockReturnValueOnce(firstNavigation as unknown as Promise<KcpData>)
        .mockResolvedValueOnce({} as KcpData);

      const staleUpdate = service.nodeChangeHook(
        {} as PortalLuigiNode,
        { context: { accountId: 'account-a' } } as unknown as PortalLuigiNode,
        { organization: 'showroom' } as unknown as NodeContext,
      );

      expect(completeFirstTargetUpdate).not.toHaveBeenCalled();

      await service.nodeChangeHook(
        {} as PortalLuigiNode,
        { context: { accountId: 'account-b' } } as unknown as PortalLuigiNode,
        { organization: 'showroom' } as unknown as NodeContext,
      );

      expect(completeSecondTargetUpdate).toHaveBeenCalledWith({
        organization: 'showroom',
        accountId: 'account-b',
        portalPermissions: {},
      });

      resolveFirstNavigation();
      await staleUpdate;

      expect(completeFirstTargetUpdate).toHaveBeenCalledWith({
        organization: 'showroom',
        accountId: 'account-a',
        portalPermissions: {},
      });
    });

    it('keeps the resolved path parameters of the current context', async () => {
      await service.nodeChangeHook(
        {} as PortalLuigiNode,
        {
          context: {
            accountId: ':core_platform-mesh_io_accountId',
            navigationContext: 'account',
          },
        } as unknown as PortalLuigiNode,
        {
          organization: 'showroom',
          accountId: 'ig-1',
        } as unknown as NodeContext,
      );

      expect(completeTargetUpdate).toHaveBeenCalledWith({
        organization: 'showroom',
        accountId: 'ig-1',
        navigationContext: 'account',
        portalPermissions: {},
      });
    });

    it('publishes the resolver-enriched path for a nested account', async () => {
      mockCrdGatewayKcpPatchResolver.resolveCrdGatewayKcpPath.mockImplementation(
        async (nextNode) => {
          nextNode.context.kcpPath = 'root:orgs:showroom:parent:child';
          nextNode.context.accountPath = 'parent:child';
          return {
            kcpPath: nextNode.context.kcpPath,
            accountPath: nextNode.context.accountPath,
          };
        },
      );

      await service.nodeChangeHook(
        {} as PortalLuigiNode,
        { context: { accountId: 'child' } } as unknown as PortalLuigiNode,
        {
          organization: 'showroom',
          kcpPath: 'root:orgs:showroom:parent',
        } as unknown as NodeContext,
      );

      expect(completeTargetUpdate).toHaveBeenCalledWith({
        organization: 'showroom',
        accountId: 'child',
        accountPath: 'parent:child',
        kcpPath: 'root:orgs:showroom:parent:child',
        portalPermissions: {},
      });
    });
  });

  describe('accumulatePortalPermissions', () => {
    it('uses prevNode.context.portalPermissions as base when it exists', async () => {
      const prevNode = {
        context: { portalPermissions: { pods: ['get'] } },
      } as unknown as PortalLuigiNode;
      const nextNode = { context: {} } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({ pods: ['get'] });
    });

    it('falls back to currentContext.portalPermissions when prevNode has no portalPermissions', async () => {
      const prevNode = { context: {} } as PortalLuigiNode;
      const nextNode = { context: {} } as PortalLuigiNode;
      const currentContext = {
        portalPermissions: { namespaces: ['list'] },
      } as unknown as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({
        namespaces: ['list'],
      });
    });

    it('falls back to empty object when both prevNode and currentContext have no portalPermissions', async () => {
      const prevNode = { context: {} } as PortalLuigiNode;
      const nextNode = { context: {} } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({});
    });

    it('merges nextNode.context.nodesPermissions into portalPermissions', async () => {
      const prevNode = {} as PortalLuigiNode;
      const nextNode = {
        context: {
          nodesPermissions: [
            { resource: 'pods', actions: ['get', 'list'] },
            { resource: 'services', actions: ['get'] },
          ],
        },
      } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({
        pods: ['get', 'list'],
        services: ['get'],
      });
    });

    it('leaves portalPermissions as empty object when nextNode.context.nodesPermissions is absent', async () => {
      const prevNode = {} as PortalLuigiNode;
      const nextNode = { context: {} } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({});
    });

    it('sets currentContext.portalPermissions with the merged result', async () => {
      const prevNode = {
        context: { portalPermissions: { secrets: ['get'] } },
      } as unknown as PortalLuigiNode;
      const nextNode = {
        context: {
          nodesPermissions: [{ resource: 'pods', actions: ['list'] }],
        },
      } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({
        secrets: ['get'],
        pods: ['list'],
      });
    });

    it('sets nextNode.context.portalPermissions to the same object as currentContext.portalPermissions', async () => {
      const prevNode = {} as PortalLuigiNode;
      const nextNode = {
        context: {
          nodesPermissions: [{ resource: 'pods', actions: ['get'] }],
        },
      } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(nextNode.context.portalPermissions).toBe(
        currentContext['portalPermissions'],
      );
    });

    it('overrides an existing resource entry with new actions from nodesPermissions', async () => {
      const prevNode = {
        context: { portalPermissions: { pods: ['get'] } },
      } as unknown as PortalLuigiNode;
      const nextNode = {
        context: {
          nodesPermissions: [
            { resource: 'pods', actions: ['get', 'list', 'create'] },
          ],
        },
      } as PortalLuigiNode;
      const currentContext = {} as NodeContext;

      await service.nodeChangeHook(prevNode, nextNode, currentContext);

      expect(currentContext['portalPermissions']).toEqual({
        pods: ['get', 'list', 'create'],
      });
    });
  });
});
