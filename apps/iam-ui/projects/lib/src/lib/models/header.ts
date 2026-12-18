import { StatusInfo } from './status-info';

export interface Header {
  title: string;
  subtitle: string;
  keyInfo?: InfoLabel;
  statusInfo?: StatusInfo;
}

export interface InfoLabel {
  /**
   * Color accent for the info label (1–10, or any string accepted by ui5-tag's colorScheme).
   */
  color?: string | number;
  text: string;
}
