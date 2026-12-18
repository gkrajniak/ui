import { IContextMessage, IamLuigiContextService } from '../../../services';
import { DashboardComponent } from './dashboard.component';
import { TestBed } from '@angular/core/testing';
import { MockService } from 'ng-mocks';
import { of } from 'rxjs';

describe('DashboardComponent', () => {
  let luigiContextService: IamLuigiContextService;
  let component: DashboardComponent;

  beforeEach(() => {
    luigiContextService = MockService(IamLuigiContextService);

    component = TestBed.configureTestingModule({
      providers: [
        { provide: IamLuigiContextService, useValue: luigiContextService },
      ],
    }).runInInjectionContext(() => new DashboardComponent());
  });

  describe('ngOnInit', () => {
    it('should set sidebarEnabled to true and set layout to TwoColumnsStartExpanded if sidebar is present in context', function () {
      // given
      luigiContextService.contextObservable = () =>
        of({
          context: {
            dashboard: {
              sidebar: { title: 'sidebar title' },
            },
          },
        } as unknown as IContextMessage);

      // when
      component.ngOnInit();

      // then
      expect(component.sidebarEnabled).toBeTruthy();
      expect(component.layout()).toEqual('TwoColumnsStartExpanded');
      expect(component.sidebarTitle).toEqual('sidebar title');
    });

    it('should set sidebarEnabled to false if sidebar is not present in context', function () {
      // given
      luigiContextService.contextObservable = () =>
        of({
          context: {
            dashboard: {},
          },
        } as unknown as IContextMessage);

      // when
      component.ngOnInit();

      // then
      expect(component.sidebarEnabled).toBeFalsy();
      expect(component.layout()).toEqual('OneColumn');
    });
  });

  describe('Handle layout', () => {
    it('should set layout to the provided value if the value is not TwoColumnsMidExpanded', function () {
      // given
      component.layout.set('TwoColumnsStartExpanded');
      const layout = 'ThreeColumnsMidExpanded';

      // when
      component.layoutChange(layout);

      // then
      expect(component.layout()).toEqual(layout);
    });

    it('should set layout to OneColumn if the value is TwoColumnsMidExpanded', function () {
      // given
      component.layout.set('ThreeColumnsMidExpanded');
      const layout = 'TwoColumnsMidExpanded';

      // when
      component.layoutChange(layout);

      // then
      expect(component.layout()).toEqual('OneColumn');
    });

    it('should set layout to TwoColumnsStartExpanded', function () {
      // when
      component.closeSidebar();

      // then
      expect(component.layout()).toEqual('OneColumn');
    });
  });

  describe('onWidthChange', () => {
    it('should close the sidebar when the dashboard shrinks to phone width', () => {
      component.layout.set('TwoColumnsStartExpanded');

      component.onWidthChange(1200);
      expect(component.layout()).toEqual('TwoColumnsStartExpanded');

      component.onWidthChange(599);
      expect(component.layout()).toEqual('OneColumn');
    });

    it('should keep the sidebar opened again at phone width', () => {
      component.onWidthChange(500);
      component.layout.set('TwoColumnsStartExpanded');

      component.onWidthChange(450);

      expect(component.layout()).toEqual('TwoColumnsStartExpanded');
    });

    it('should start with the sidebar closed at phone width', () => {
      luigiContextService.contextObservable = () =>
        of({
          context: { dashboard: { sidebar: { title: 'sidebar title' } } },
        } as unknown as IContextMessage);
      component.onWidthChange(500);

      component.ngOnInit();

      expect(component.sidebarEnabled).toBeTruthy();
      expect(component.layout()).toEqual('OneColumn');
    });
  });
});
