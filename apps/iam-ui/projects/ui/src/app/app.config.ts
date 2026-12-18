import { routes } from './app.routes';
import { initializeMatomo } from './initialize-matomo';
import { ThemingService } from './micro-frontend/services/theming/theming.service';
import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideNamedApollo } from 'apollo-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideNamedApollo(() => ({})),
    provideRouter(routes, withHashLocation()),
    provideHttpClient(withXhr()),
    provideNoopAnimations(),
    provideAppInitializer(() => {
      const initializerFn = initializeMatomo();
      initializerFn();
    }),
    provideAppInitializer(() => {
      inject(ThemingService).init();
    }),
  ],
};
