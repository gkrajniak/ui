import { NodeWithLuigi } from '../dashboard-grid/models/node-with-luigi';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import {
  DynamicPage,
  DynamicPageTitle,
} from '@fundamental-ngx/ui5-webcomponents-fiori';
import { Toolbar } from '@fundamental-ngx/ui5-webcomponents/toolbar';
import { ToolbarButton } from '@fundamental-ngx/ui5-webcomponents/toolbar-button';

@Component({
  selector: 'app-dashboard-sidebar',
  imports: [DynamicPage, DynamicPageTitle, Toolbar, ToolbarButton],
  standalone: true,
  templateUrl: './dashboard-sidebar.component.html',
  styleUrl: './dashboard-sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardSidebarComponent {
  /**
   * Title that will be shown at the top of the sidebar
   */
  readonly title = input.required<string>();

  /**
   * Emits an event when the sidebar needs to be closed.
   */
  readonly closeSidebar = output<void>();

  close() {
    this.closeSidebar.emit();
  }

  onSlotChange($event: Event) {
    (
      ($event.target as HTMLSlotElement).assignedNodes() as NodeWithLuigi[]
    ).forEach((node) => {
      const layoutConfig = node?._luigi_node?.layoutConfig;
      node.setAttribute(
        'style',
        `
          order: ${layoutConfig?.order || 9999};
        `,
      );
    });
  }
}
