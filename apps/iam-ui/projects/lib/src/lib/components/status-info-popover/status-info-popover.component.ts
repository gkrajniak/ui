import { StatusInfo, StatusItem } from '../../models';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  linkedSignal,
} from '@angular/core';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Icon } from '@fundamental-ngx/ui5-webcomponents/icon';
import { List } from '@fundamental-ngx/ui5-webcomponents/list';
import { ListItemCustom } from '@fundamental-ngx/ui5-webcomponents/list-item-custom';
import { ResponsivePopover } from '@fundamental-ngx/ui5-webcomponents/responsive-popover';
import { Tag } from '@fundamental-ngx/ui5-webcomponents/tag';
import { Title } from '@fundamental-ngx/ui5-webcomponents/title';

@Component({
  selector: 'app-status-info-popover',
  imports: [
    ResponsivePopover,
    Tag,
    Icon,
    List,
    ListItemCustom,
    NgTemplateOutlet,
    Button,
    Title,
  ],
  standalone: true,
  templateUrl: './status-info-popover.component.html',
  styleUrl: './status-info-popover.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusInfoPopoverComponent {
  /** Status information shown in the tag and the popover. */
  readonly statusInfo = input.required<StatusInfo>();

  /**
   * Item shown in the popover. With only one item in `statusInfo().items` it is selected
   * right away; otherwise the popover starts with the item list.
   */
  readonly selectedItem = linkedSignal<StatusItem | null>(() => {
    const { items } = this.statusInfo();
    return items.length === 1 ? items[0] : null;
  });
  protected popoverOpen = false;
  protected opener?: HTMLElement;

  get tagDesign(): StatusItem['status'] {
    const { status, items } = this.statusInfo();
    return status ?? items[0]?.status ?? 'Neutral';
  }

  get glyph(): string {
    const { glyph, items } = this.statusInfo();
    return glyph || items[0]?.glyph;
  }

  get label(): string {
    const { label, items } = this.statusInfo();
    return label ? `${label} (${items.length})` : (items[0]?.header ?? '');
  }

  togglePopover(event: Event): void {
    event.stopPropagation();
    this.opener = event.currentTarget as HTMLElement;
    this.popoverOpen = !this.popoverOpen;
  }

  closePopover(): void {
    this.popoverOpen = false;
  }

  selectItem(item: StatusItem): void {
    this.selectedItem.set(item);
  }

  showItemList(): void {
    this.selectedItem.set(null);
  }
}
