import { IContextMessage, IamLuigiContextService } from '../../../services';
import { DashboardGridSection } from './models/dashboard-grid-section';
import { NodeWithLuigi } from './models/node-with-luigi';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';

@Component({
  selector: 'app-dashboard-grid',
  standalone: true,
  templateUrl: './dashboard-grid.component.html',
  styleUrl: './dashboard-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardGridComponent implements OnInit {
  private luigiContextService = inject(IamLuigiContextService);

  sections: DashboardGridSection[] = [];
  showSection = new Map<string, boolean>();

  ngOnInit(): void {
    this.luigiContextService
      .contextObservable()
      .subscribe((context: IContextMessage) => {
        const sections = context.context?.dashboard?.sections;
        if (sections && sections.length > 0) {
          this.sections = sections;
          // Mark all sections as hidden until at least one node is assigned to them
          this.showSection = this.sections.reduce((acc, section) => {
            acc.set(section.id, false);
            return acc;
          }, new Map<string, boolean>());
        }
      });
  }

  sectionSlotchange($event: Event, sectionId: string) {
    const nodes = ($event.target as HTMLSlotElement).assignedNodes();
    // Show the section if at least one node is assigned to it
    this.showSection.set(sectionId, nodes.length > 0);
    nodes.forEach((node) => {
      this.assignGridStylesToEachNode(node as NodeWithLuigi);
    });
  }

  slotchange($event: Event) {
    ($event.target as HTMLSlotElement).assignedNodes().forEach((node) => {
      this.assignGridStylesToEachNode(node as NodeWithLuigi);
    });
  }

  assignGridStylesToEachNode(node: NodeWithLuigi) {
    const layoutConfig = node?._luigi_node?.layoutConfig;

    if (layoutConfig) {
      node.setAttribute(
        'style',
        `
          height: auto;
          grid-row: ${layoutConfig.row || 'auto'};
          grid-column: ${layoutConfig.column || 'auto'};
          order: ${layoutConfig.order || 9999};
        `,
      );
    }
  }
}
