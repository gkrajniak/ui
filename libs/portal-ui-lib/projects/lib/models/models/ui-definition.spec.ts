import {
  DashboardAction,
  DashboardCardAction,
  DashboardCardConfig,
  DashboardCustomAction,
  DashboardDefinition,
  DashboardDownloadKubeconfigFromSecretRefAction,
  DetailView,
  ListView,
  UIDefinition,
  UiView,
} from './ui-definition';
import { CardConfig, DashboardConfig, SectionConfig } from '@openmfp/ngx';

describe('DashboardDefinition', () => {
  const detailView: DetailView = {
    dashboard: {
      config: { editable: true },
      sections: [{ id: 'overview', title: 'Overview' }],
      customActions: [
        {
          action: 'openInModal',
          text: 'Create component',
          icon: 'add',
          path: '/workspaces/{context.accountPath}/components/create',
          modalSettings: { title: 'Create component', size: 'm' },
          requirePermission: 'create',
        },
        {
          action: 'download-kubeconfig-from-secret-ref',
          text: 'Download cluster kubeconfig',
          resourceProperty: 'status.kubeconfig.secretRef.name',
        },
      ],
      cards: [
        {
          id: 'components',
          label: 'Components',
          w: 6,
          sectionId: 'overview',
          type: 'angular',
          component: 'mfp-data-fetch-list-card',
          componentTemplate: {
            actions: [
              {
                key: 'create',
                text: 'Create component',
                action: 'openInModal',
                path: '/workspaces/{context.accountPath}/components/create',
                modalSettings: { title: 'Create component', size: 'm' },
                reloadOnSubmit: true,
                requirePermission: 'create',
              },
              {
                key: 'open',
                text: 'Open all',
                action: 'navigate',
                path: '/workspaces/{context.accountPath}/components',
              },
            ],
          },
          componentInputs: {
            data: {
              request: {
                url: '{context.portalContext.crdGatewayApiUrl}',
                method: 'POST',
              },
              path: 'data.components.items',
            },
          },
        },
      ],
      availableCards: [],
    },
  };

  it('accepts a detail view dashboard with header buttons and card actions', () => {
    expect(detailView.dashboard?.customActions).toHaveLength(2);
    expect(
      detailView.dashboard?.cards?.[0].componentTemplate?.actions,
    ).toHaveLength(2);
  });

  it('accepts a list view dashboard', () => {
    const listView: ListView = {
      dashboard: {
        sections: [{ id: 'related', title: 'Related' }],
        customActions: [{ action: 'navigate', text: 'Docs', path: '/docs' }],
      },
    };

    expect(listView.dashboard?.sections).toHaveLength(1);
  });

  it('passes configured cards and sections to the mfp-dashboard inputs', () => {
    expectTypeOf<DashboardCardConfig>().toExtend<CardConfig>();
    expectTypeOf<NonNullable<DashboardDefinition['sections']>>().toEqualTypeOf<
      SectionConfig[]
    >();
    expectTypeOf<
      NonNullable<DashboardDefinition['config']>
    >().toEqualTypeOf<DashboardConfig>();
  });

  it('requires key and text on card actions', () => {
    expectTypeOf<{
      action: 'navigate';
      path: string;
    }>().not.toExtend<DashboardCardAction>();
    expectTypeOf<{
      key: string;
      text: string;
      action: 'navigate';
      path: string;
    }>().toExtend<DashboardCardAction>();
  });

  it('shares the action fields between header buttons and card actions', () => {
    expectTypeOf<DashboardCardAction>().toExtend<
      Omit<DashboardAction, 'text'>
    >();
    expectTypeOf<DashboardAction>().toExtend<DashboardCustomAction>();
  });

  it('requires resourceProperty on the kubeconfig header button', () => {
    expectTypeOf<{
      action: 'download-kubeconfig-from-secret-ref';
    }>().not.toExtend<DashboardDownloadKubeconfigFromSecretRefAction>();
  });

  it('offers a dashboard only on the list and detail views', () => {
    expectTypeOf<UiView>().not.toHaveProperty('dashboard');
    expectTypeOf<NonNullable<UIDefinition['createView']>>().not.toHaveProperty(
      'dashboard',
    );
    expectTypeOf<ListView>().toHaveProperty('dashboard');
    expectTypeOf<DetailView>().toHaveProperty('dashboard');
  });
});
