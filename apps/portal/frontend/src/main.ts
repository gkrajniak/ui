import { routes } from './app/app.routes';
import { PMAuthConfigService } from './app/services/pm-auth-config.service';
import { PMCustomGlobalNodesService } from './app/services/pm-custom-global-nodes.service';
import { PMStaticSettingsConfigService } from './app/services/pm-static-settings-config.service';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import {
  AuthConfigService,
  PortalComponent,
  PortalOptions,
  providePortal,
} from '@openmfp/portal-ui-lib';
import {
  CustomNodeProcessingServiceImpl,
  CustomRoutingConfigServiceImpl,
  HeaderBarConfigServiceImpl,
  LuigiExtendedGlobalContextConfigServiceImpl,
  NavigationRedirectStrategyServiceImpl,
  NodeChangeHookConfigServiceImpl,
  NodeContextProcessingServiceImpl,
  OpenPersistentPanelListener,
  UserProfileConfigServiceImpl,
  errorComponentConfig,
} from '@platform-mesh/portal-ui-lib/portal-options';

const portalOptions: PortalOptions = {
  staticSettingsConfigService: PMStaticSettingsConfigService,
  nodeChangeHookConfigService: NodeChangeHookConfigServiceImpl,
  customMessageListeners: [OpenPersistentPanelListener],
  customGlobalNodesService: PMCustomGlobalNodesService,
  customNodeProcessingService: CustomNodeProcessingServiceImpl,
  errorComponentConfig,
  nodeContextProcessingService: NodeContextProcessingServiceImpl,
  luigiExtendedGlobalContextConfigService:
    LuigiExtendedGlobalContextConfigServiceImpl,
  headerBarConfigService: HeaderBarConfigServiceImpl,
  userProfileConfigService: UserProfileConfigServiceImpl,
  routingConfigService: CustomRoutingConfigServiceImpl,
  navigationRedirectStrategy: NavigationRedirectStrategyServiceImpl,
};

bootstrapApplication(PortalComponent, {
  providers: [
    provideRouter(routes),
    providePortal(portalOptions),
    { provide: AuthConfigService, useClass: PMAuthConfigService },
    provideZonelessChangeDetection(),
  ],
}).catch((err) => {
  console.error(err);
});
