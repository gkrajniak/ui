import { ThemingService } from './theming.service';
import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, ParamMap, convertToParamMap } from '@angular/router';
import {
  getTheme,
  setTheme,
} from '@ui5/webcomponents-base/dist/config/Theme.js';
import { Subject } from 'rxjs';

describe('ThemingService', () => {
  let queryParamMap: Subject<ParamMap>;

  const createService = (href: string): ThemingService => {
    queryParamMap = new Subject<ParamMap>();
    TestBed.configureTestingModule({
      providers: [
        { provide: DOCUMENT, useValue: { location: { href } } },
        { provide: ActivatedRoute, useValue: { queryParamMap } },
      ],
    });
    return TestBed.inject(ThemingService);
  };

  beforeEach(async () => {
    await setTheme('sap_horizon');
  });

  it.each([
    'https://host/ui/?sap-theme=sap_horizon_dark#/members',
    'https://host/ui/#/members?foo=1&sap-theme=sap_horizon_dark',
  ])('should apply the theme from %s', (href) => {
    createService(href).init();

    expect(getTheme()).toBe('sap_horizon_dark');
  });

  it('should keep the current theme without the parameter', () => {
    createService('https://host/ui/#/members').init();

    expect(getTheme()).toBe('sap_horizon');
  });

  it('should follow theme changes in the route query params', () => {
    createService('https://host/ui/#/members').init();

    queryParamMap.next(convertToParamMap({ 'sap-theme': 'sap_horizon_hcb' }));

    expect(getTheme()).toBe('sap_horizon_hcb');
  });
});
