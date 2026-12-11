import { InjectionToken } from '@angular/core';

export interface DashboardEnv {
  mockGraphql?: boolean;
}

export const ENV = new InjectionToken<DashboardEnv>('ENV');
