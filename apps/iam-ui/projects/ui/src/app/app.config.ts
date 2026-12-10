import { routes } from './app.routes';
import { initializeMatomo } from './initialize-matomo';
import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  ApplicationConfig,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withHashLocation } from '@angular/router';
import {
  ContentDensityMode,
  provideContentDensity,
  provideTheming,
} from '@fundamental-ngx/core';
import { provideNamedApollo } from 'apollo-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideNamedApollo(() => ({})),
    provideRouter(routes, withHashLocation()),
    provideContentDensity({
      storage: 'memory',
      defaultGlobalContentDensity: ContentDensityMode.COMPACT,
    }),
    provideHttpClient(withXhr()),
    provideTheming({ themeQueryParam: 'sap-theme' }),
    provideNoopAnimations(),
    provideAppInitializer(() => {
      const initializerFn = initializeMatomo();
      initializerFn();
    }),
  ],
};
