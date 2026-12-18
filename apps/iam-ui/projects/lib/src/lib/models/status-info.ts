import type TagDesign from '@ui5/webcomponents/dist/types/TagDesign.js';

export interface StatusInfo {
  label?: string;
  /** `ui5-tag` design of the status; defaults to the first item's status. */
  status?: `${TagDesign}`;
  glyph?: string;
  items: StatusItem[];
}

export interface StatusItem {
  header: string;
  content: string;
  /** `ui5-tag` design of the item. */
  status: `${TagDesign}`;
  glyph: string;
}
