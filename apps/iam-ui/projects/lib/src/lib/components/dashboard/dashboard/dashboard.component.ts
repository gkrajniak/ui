import { Header } from '../../../models';
import { IamLuigiContextService } from '../../../services';
import { StatusInfoPopoverComponent } from '../../status-info-popover';
import { DashboardGridComponent } from '../dashboard-grid/dashboard-grid.component';
import { DashboardSidebarComponent } from '../dashboard-sidebar/dashboard-sidebar.component';
import { dashboardLayoutsConfiguration } from './providers/flexible-layout-config';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterRenderEffect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  DynamicPage,
  DynamicPageHeader,
  DynamicPageTitle,
  FlexibleColumnLayout,
} from '@fundamental-ngx/ui5-webcomponents-fiori';
import { Tag } from '@fundamental-ngx/ui5-webcomponents/tag';
import { Title } from '@fundamental-ngx/ui5-webcomponents/title';
import { Toolbar } from '@fundamental-ngx/ui5-webcomponents/toolbar';
import { ToolbarButton } from '@fundamental-ngx/ui5-webcomponents/toolbar-button';
import type FCLLayoutType from '@ui5/webcomponents-fiori/dist/types/FCLLayout.js';

/** Layout values of the UI5 FlexibleColumnLayout. */
type FCLLayout = `${FCLLayoutType}`;

/**
 * Width (px) up to which the UI5 FlexibleColumnLayout shows only one column and ignores
 * `layoutsConfiguration`; the two-column layouts then show only the sidebar.
 */
const FCL_PHONE_MAX_WIDTH = 599;

@Component({
  selector: 'app-dashboard',
  imports: [
    FlexibleColumnLayout,
    NgTemplateOutlet,
    DashboardSidebarComponent,
    DynamicPage,
    DynamicPageHeader,
    DynamicPageTitle,
    Tag,
    Title,
    Toolbar,
    ToolbarButton,
    DashboardGridComponent,
    StatusInfoPopoverComponent,
  ],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private luigiContextService = inject(IamLuigiContextService);
  private readonly dashboardElement =
    viewChild<ElementRef<HTMLElement>>('dashboard');
  private phoneWidth = false;

  readonly layout = signal<FCLLayout>('OneColumn');
  sidebarEnabled = false;
  sidebarTitle = '';
  protected readonly layoutsConfiguration = dashboardLayoutsConfiguration;

  /**
   * Header that will be shown at the top of the dashboard
   */
  readonly header = input<Header>();

  constructor() {
    afterRenderEffect((onCleanup) => {
      const element = this.dashboardElement()?.nativeElement;
      if (!element) {
        return;
      }
      const observer = new ResizeObserver(([entry]) => {
        this.onWidthChange(entry.contentRect.width);
      });
      observer.observe(element);
      onCleanup(() => {
        observer.disconnect();
      });
    });
  }

  ngOnInit(): void {
    this.luigiContextService.contextObservable().subscribe((context) => {
      const sidebar = context.context?.dashboard?.sidebar;
      if (sidebar && Object.keys(sidebar).length > 0) {
        this.sidebarEnabled = true;
        this.layout.set(
          this.phoneWidth ? 'OneColumn' : 'TwoColumnsStartExpanded',
        );
        this.sidebarTitle = sidebar.title || '';
      }
    });
  }

  /**
   * Applies the requested layout. TwoColumnsMidExpanded ("Hide Info Panel")
   * collapses the sidebar to OneColumn.
   */
  layoutChange(layout: FCLLayout) {
    this.layout.set(layout === 'TwoColumnsMidExpanded' ? 'OneColumn' : layout);
  }

  isLayoutFullscreen() {
    return this.layout() === 'OneColumn';
  }

  closeSidebar() {
    this.layout.set('OneColumn');
  }

  /**
   * At phone width the two-column layouts would hide the dashboard and its "Hide Info Panel"
   * button behind the sidebar, so the sidebar closes when the dashboard opens at or shrinks
   * to phone width. "Show Info Panel" still opens it, and its close button gets back.
   */
  onWidthChange(width: number): void {
    const phoneWidth = width <= FCL_PHONE_MAX_WIDTH;
    if (phoneWidth && !this.phoneWidth) {
      this.closeSidebar();
    }
    this.phoneWidth = phoneWidth;
  }
}
