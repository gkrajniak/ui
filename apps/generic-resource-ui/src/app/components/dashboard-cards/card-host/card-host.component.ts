import { BarChartCardComponent } from '../bar-chart-card/bar-chart-card.component';
import { CountCardComponent } from '../count-card/count-card.component';
import { ListCardComponent } from '../list-card/list-card.component';
import { StatusSummaryCardComponent } from '../status-summary-card/status-summary-card.component';
import { StatusTableCardComponent } from '../status-table-card/status-table-card.component';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DashboardCardSpec, ResourceNodeContext } from 'models/index';

@Component({
  selector: 'app-card-host',
  imports: [
    CountCardComponent,
    ListCardComponent,
    StatusSummaryCardComponent,
    StatusTableCardComponent,
    BarChartCardComponent,
  ],
  template: `
    @switch (spec().type) {
      @case ('count-card') {
        <app-count-card [context]="context()" [spec]="spec()" />
      }
      @case ('list') {
        <app-list-card [context]="context()" [spec]="spec()" />
      }
      @case ('status-summary') {
        <app-status-summary-card [context]="context()" [spec]="spec()" />
      }
      @case ('status-table') {
        <app-status-table-card [context]="context()" [spec]="spec()" />
      }
      @case ('bar-chart') {
        <app-bar-chart-card [context]="context()" [spec]="spec()" />
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardHostComponent {
  readonly spec = input.required<DashboardCardSpec>();
  readonly context = input.required<ResourceNodeContext>();
}
