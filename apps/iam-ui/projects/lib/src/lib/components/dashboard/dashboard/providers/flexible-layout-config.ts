import type { LayoutConfiguration } from '@ui5/webcomponents-fiori/dist/FlexibleColumnLayout.js';

/**
 * Custom column proportions for the UI5 FlexibleColumnLayout.
 * Shows a wide content area (75%) and narrow sidebar (25%) for two-column layouts.
 */
export const dashboardLayoutsConfiguration: LayoutConfiguration = {
  desktop: {
    TwoColumnsStartExpanded: { layout: ['75%', '25%', '0px'] },
    TwoColumnsMidExpanded: { layout: ['75%', '25%', '0px'] },
  },
  tablet: {
    TwoColumnsStartExpanded: { layout: ['75%', '25%', '0px'] },
    TwoColumnsMidExpanded: { layout: ['75%', '25%', '0px'] },
  },
};
