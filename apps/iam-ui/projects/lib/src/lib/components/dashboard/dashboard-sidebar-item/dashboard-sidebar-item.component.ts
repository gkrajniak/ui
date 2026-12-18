import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BusyIndicator } from '@fundamental-ngx/ui5-webcomponents/busy-indicator';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';

@Component({
  selector: 'app-dashboard-sidebar-item',
  imports: [Button, BusyIndicator],
  standalone: true,
  templateUrl: './dashboard-sidebar-item.component.html',
  styleUrl: './dashboard-sidebar-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardSidebarItemComponent {
  collapsed = false;

  /**
   * The title of the sidebar item.
   */
  readonly title = input.required<string>();

  /**
   * Indicates whether the sidebar item is in a loading state.
   */
  readonly loading = input(false);

  toggleCollapse() {
    this.collapsed = !this.collapsed;
  }
}
