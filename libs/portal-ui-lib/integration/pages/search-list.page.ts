import type { NavigationNode } from './portal-shell.ts';
import { type Locator, type Page, expect } from '@playwright/test';

export class SearchListPage {
  static readonly viewName = 'search-list-dynamic-page';
  static readonly navigation: NavigationNode = {
    pathSegment: 'widgets',
    label: 'Widgets',
  };

  static readonly httpBinsNavigation: NavigationNode = {
    pathSegment: 'search-httpbins',
    label: 'Search Http Bins',
  };

  readonly itemsPerPage: Locator;
  readonly title: Locator;
  readonly description: Locator;
  readonly searchInput: Locator;
  readonly clearSearchIcon: Locator;
  readonly tabs: Locator;
  readonly table: Locator;
  readonly errorState: Locator;
  readonly sortSettingsButton: Locator;
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
    this.itemsPerPage = page.getByRole('combobox', {
      name: 'Items per page',
      exact: true,
    });
    this.title = page.getByTestId('search-list-title');
    this.description = page.getByTestId('search-list-description');
    this.searchInput = page.getByTestId('search-list-search-input');
    this.clearSearchIcon = page.getByTestId('search-list-clear-icon');
    this.tabs = page.getByTestId('search-list-tab-container');
    this.table = page.getByTestId('search-list-table');
    this.errorState = page.getByTestId('search-list-error-state');
    this.sortSettingsButton = page.getByTestId(
      'search-list-sort-settings-button',
    );
  }

  static path(accountName: string): string {
    return `/home/accounts/${accountName}/${SearchListPage.navigation.pathSegment}`;
  }

  static httpBinsPath(accountName: string): string {
    return `/home/accounts/${accountName}/${SearchListPage.httpBinsNavigation.pathSegment}`;
  }

  row(name: string): Locator {
    return this.page.getByRole('row', { name });
  }

  async search(term: string): Promise<void> {
    const input = this.searchInput.locator('input');
    await input.fill(term);
    await input.press('Enter');
  }

  tab(label: string, count: number): Locator {
    return this.page.getByRole('tab', {
      name: `${label} (${count})`,
      exact: true,
    });
  }

  resourceRow(name: string, namespace: string): Locator {
    return this.page.getByRole('row', {
      name: `${name} ${namespace}`,
      exact: true,
    });
  }

  async selectLimit(limit: number): Promise<void> {
    await this.itemsPerPage.click();
    await this.page
      .getByRole('option', { name: String(limit), exact: true })
      .click();
  }

  async selectPage(page: number): Promise<void> {
    await this.page
      .getByRole('button', { name: String(page), exact: true })
      .click();
  }

  // ── Sort settings dialog ──────────────────────────────────────────────────

  /** The ui5-view-settings-dialog element. Playwright pierces its open shadow root. */
  get sortDialog(): Locator {
    return this.page.getByTestId('generic-table-sort-settings-dialog');
  }

  /**
   * Returns true when the VSD's `open` DOM property is true (the dialog is
   * fully open and its list items are ready to interact with).
   */
  async isSortDialogOpen(): Promise<boolean> {
    const count = await this.sortDialog.count();
    if (!count) return false;
    return this.sortDialog
      .first()
      .evaluate((d) => !!(d as HTMLElement & Record<string, unknown>)['open']);
  }

  /**
   * Waits for the VSD to be open by polling its `open` DOM property (which is
   * true once Angular sets `sortSettingsOpen=true`).
   */
  async waitForSortDialog(): Promise<void> {
    await expect
      .poll(() => this.isSortDialogOpen(), { timeout: 5000 })
      .toBe(true);
  }

  /**
   * Waits for the VSD to close (d.open property false).
   */
  async waitForSortDialogClosed(): Promise<void> {
    await expect
      .poll(() => this.isSortDialogOpen(), { timeout: 5000 })
      .toBe(false);
  }
}
