import { DashboardSidebarItemComponent } from './dashboard-sidebar-item.component';
import { TestBed } from '@angular/core/testing';

describe('DashboardSidebarItemComponent', () => {
  let component: DashboardSidebarItemComponent;

  beforeEach(() => {
    component = TestBed.runInInjectionContext(
      () => new DashboardSidebarItemComponent(),
    );
  });

  it('should toggle collapsed', () => {
    // given
    component.collapsed = false;

    // when
    component.toggleCollapse();

    // then
    expect(component.collapsed).toBeTruthy();
  });
});
