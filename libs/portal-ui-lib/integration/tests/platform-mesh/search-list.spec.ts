import type { PortalBackendMock } from '../../backend/portal-backend-mock.ts';
import { expect, test } from '../../fixtures/portal-test.ts';
import {
  restMocks,
  searchErrorMocks,
  searchMocks,
} from '../../mocks/mock-catalog.ts';
import { AccountDashboardPage } from '../../pages/account-dashboard.page.ts';
import { AccountsListPage } from '../../pages/accounts-list.page.ts';
import { type ErrorCode, ErrorPage } from '../../pages/error.page.ts';
import { OverviewPage } from '../../pages/overview.page.ts';
import { PortalShell } from '../../pages/portal-shell.ts';
import { SearchListPage } from '../../pages/search-list.page.ts';
import type { Page } from '@playwright/test';

const selectedAccount = 'account-gamma';
const specialQuery = 'httpbin <demo> "quoted" / &';
const listedWidgets = ['widget-alpha', 'widget-beta'];
const accountNavigation = [
  AccountDashboardPage.navigation,
  SearchListPage.navigation,
];
const invalidQueryDetail = 'The search query is invalid.';

const searchFailures: {
  description: string;
  mockFile: string;
  errorCode: ErrorCode;
}[] = [
  {
    description: 'HTTP 401 Unauthorized',
    mockFile: searchErrorMocks.http401Unauthorized,
    errorCode: 401,
  },
  {
    description: 'HTTP 403 Forbidden',
    mockFile: searchErrorMocks.http403Forbidden,
    errorCode: 403,
  },
  {
    description: 'HTTP 404 Not Found',
    mockFile: searchErrorMocks.http404NotFound,
    errorCode: 404,
  },
  {
    description: 'HTTP 500 Internal Server Error',
    mockFile: searchErrorMocks.http500InternalServerError,
    errorCode: 500,
  },
];

test.describe('search list page', () => {
  let errorPage: ErrorPage;
  let portalShell: PortalShell;
  let searchList: SearchListPage;

  test.beforeEach(({ page, portalBackend }) => {
    errorPage = new ErrorPage(page);
    portalShell = new PortalShell(page);
    searchList = new SearchListPage(page);
    portalBackend.respondToAccountEntityConfig(
      selectedAccount,
      restMocks.accountEntityConfigWithSearchList,
    );
  });

  test('shows the header and the found resources', async ({ page }) => {
    await page.goto(SearchListPage.path(selectedAccount));

    await expectHeaderShown();
    await expectWidgetsShown();
    await expect(searchList.errorState).toHaveCount(0);
    await expectStaysOnSearchList(page);
    await expect(portalShell.alert).toHaveCount(0);
  });

  test('search runs and omits fields when the resources index endpoint fails', async ({
    page,
    portalBackend,
  }) => {
    portalBackend.respondToSearchResources(searchMocks.indexedResourcesError);

    await page.goto(SearchListPage.path(selectedAccount));

    await expect(searchList.table).toBeVisible();
    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.fields).toBeUndefined();
  });

  test.describe('when the search fails', () => {
    for (const failure of searchFailures) {
      test(`keeps the header, the URL and the side navigation and shows the ${failure.errorCode} error instead of the table for ${failure.description}`, async ({
        page,
        portalBackend,
      }) => {
        portalBackend.respondToSearch(failure.mockFile);

        await page.goto(SearchListPage.path(selectedAccount));

        await errorPage.expectShown(failure.errorCode);
        await expectHeaderShown();
        await expect(searchList.table).toHaveCount(0);
        await errorPage.expectRecoveryAction(failure.errorCode);
        await expectStaysOnSearchList(page);
        await expect(portalShell.alert).toHaveCount(0);
      });
    }

    test('does not show the technical message of the request as the subtitle', async ({
      page,
      portalBackend,
    }) => {
      portalBackend.respondToSearch(
        searchErrorMocks.http500InternalServerError,
      );

      await page.goto(SearchListPage.path(selectedAccount));

      await errorPage.expectShown(500);
      await expect(errorPage.subtitle).toHaveText('Please try again.');
    });

    test('shows the resources after a successful retry', async ({
      page,
      portalBackend,
    }) => {
      portalBackend.respondToSearch(
        searchErrorMocks.http500InternalServerError,
      );
      await page.goto(SearchListPage.path(selectedAccount));
      await errorPage.expectShown(500);

      portalBackend.respondToSearch(searchMocks.resultsWithTwoWidgets);
      await errorPage.retryButton.click();

      await expectWidgetsShown();
      await expect(searchList.errorState).toHaveCount(0);
    });
  });

  test.describe('when a search term causes the failure', () => {
    test('shows the detail of the response and keeps the term in the search input and the URL', async ({
      page,
      portalBackend,
    }) => {
      await page.goto(SearchListPage.path(selectedAccount));
      await expectWidgetsShown();

      portalBackend.respondToSearch(searchErrorMocks.http400InvalidQuery);
      await searchList.search('bad:query');

      await errorPage.expectShown(500);
      await expect(errorPage.subtitle).toHaveText(invalidQueryDetail);
      await expectHeaderShown();
      await expect(searchList.searchInput.locator('input')).toHaveValue(
        'bad:query',
      );
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('~q') === 'bad:query',
      );
      expect(searchTerms(portalBackend)).toContain('bad:query');
    });

    test('recovers when the user searches for another term', async ({
      page,
      portalBackend,
    }) => {
      await page.goto(SearchListPage.path(selectedAccount));
      await expectWidgetsShown();
      portalBackend.respondToSearch(searchErrorMocks.http400InvalidQuery);
      await searchList.search('bad:query');
      await expect(errorPage.subtitle).toHaveText(invalidQueryDetail);

      portalBackend.respondToSearch(searchMocks.resultsWithTwoWidgets);
      await searchList.search('widget');

      await expectWidgetsShown();
      await expect(searchList.errorState).toHaveCount(0);
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('~q') === 'widget',
      );
    });

    test('recovers when the user clears the search', async ({
      page,
      portalBackend,
    }) => {
      await page.goto(SearchListPage.path(selectedAccount));
      await expectWidgetsShown();
      portalBackend.respondToSearch(searchErrorMocks.http400InvalidQuery);
      await searchList.search('bad:query');
      await expect(errorPage.subtitle).toHaveText(invalidQueryDetail);

      portalBackend.respondToSearch(searchMocks.resultsWithTwoWidgets);
      await searchList.clearSearchIcon.click();

      await expectWidgetsShown();
      await expect(searchList.searchInput.locator('input')).toHaveValue('');
      await expect(page).toHaveURL((url) => !url.searchParams.has('~q'));
    });

    test('recovers from a failing term opened from the URL', async ({
      page,
      portalBackend,
    }) => {
      portalBackend.respondToSearch(searchErrorMocks.http400InvalidQuery);
      await page.goto(`${SearchListPage.path(selectedAccount)}?~q=bad:query`);
      await expect(errorPage.subtitle).toHaveText(invalidQueryDetail);
      await expect(searchList.searchInput.locator('input')).toHaveValue(
        'bad:query',
      );

      portalBackend.respondToSearch(searchMocks.resultsWithTwoWidgets);
      await searchList.search('widget');

      await expectWidgetsShown();
    });
  });

  test.describe('when the user may not list the resources', () => {
    test('shows the 403 error without a retry and without a search request', async ({
      page,
      portalBackend,
    }) => {
      portalBackend.respondToAccountEntityConfig(
        selectedAccount,
        restMocks.accountEntityConfigWithSearchListWithoutListPermission,
      );

      await page.goto(SearchListPage.path(selectedAccount));

      await errorPage.expectShown(403);
      await expect(searchList.title).toBeVisible();
      await expect(searchList.table).toHaveCount(0);
      await expect(errorPage.retryButton).toHaveCount(0);
      await expect(errorPage.subtitle).toHaveText('');
      expect(portalBackend.requestsTo('searchResources')).toEqual([]);
    });
  });

  async function expectHeaderShown() {
    await expect(searchList.title).toHaveText('widgets');
    await expect(searchList.description).toContainText(
      'This page displays the created widgets',
    );
    await expect(searchList.searchInput).toBeVisible();
    await expect(searchList.tabs).toBeVisible();
  }

  async function expectWidgetsShown() {
    await expect(searchList.table).toBeVisible();
    for (const widget of listedWidgets) {
      await expect(searchList.row(widget)).toBeVisible();
    }
  }

  async function expectStaysOnSearchList(page: Page) {
    await expect(page).toHaveURL(
      (url) => url.pathname === SearchListPage.path(selectedAccount),
    );
    await expect(portalShell.sideNavigationItems).toHaveText(
      accountNavigation.map((node) => node.label),
    );
    await expect
      .poll(() => portalShell.renderedViews())
      .toEqual([SearchListPage.viewName]);
  }

  function searchTerms(portalBackend: PortalBackendMock) {
    return portalBackend
      .requestsTo('searchResources')
      .map((request) => request.searchTerm);
  }
});

test.describe('search list node parameters', () => {
  let searchList: SearchListPage;

  test.beforeEach(async ({ page, portalBackend }) => {
    searchList = new SearchListPage(page);
    const portalShell = new PortalShell(page);
    const accountsList = new AccountsListPage(page);
    const dashboard = new AccountDashboardPage(page);
    portalBackend.respondToAccountEntityConfig(
      selectedAccount,
      restMocks.accountEntityConfigWithDashboardAndSearch,
    );
    portalBackend.respondToSearch(searchMocks.httpBinsWithTwelveSearchResults);

    await portalShell.open();
    await expect(page).toHaveURL(OverviewPage.path);
    await portalShell.navigationItem(AccountsListPage.navigation).click();
    await accountsList.openAccount(selectedAccount);
    await expect(dashboard.field('spec.displayName')).toContainText(
      `Display name of ${selectedAccount}`,
    );
    await expect
      .poll(() => portalShell.renderedViews())
      .toEqual([AccountDashboardPage.viewName]);
    await portalShell.navigationItem(SearchListPage.httpBinsNavigation).click();
    await expect(searchList.resourceRow('httpbin-001', 'team-a')).toBeVisible();
  });

  test('restores search text, tab, page and limit from node parameters after reload', async ({
    page,
    portalBackend,
  }) => {
    const params = {
      namespace: 'team-b',
      '~q': specialQuery,
      '~page': '2',
      '~limit': '5',
      '~tab': 'team-b',
      '~other': 'preserved',
    };
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?${new URLSearchParams(params)}`,
    );

    for (const reload of [false, true]) {
      if (reload) await page.reload();
      await expect(searchList.searchInput.locator('input')).toHaveValue(
        specialQuery,
      );
      await expect(searchList.itemsPerPage).toHaveText('5');
      await expect(searchList.tab('Team B', 6)).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(
        searchList.resourceRow('httpbin-012', 'team-b'),
      ).toBeVisible();
      await expectParams(page, params);
      expect(
        portalBackend
          .requestsTo('searchResources')
          .filter((request) => request.search?.limit !== 1)
          .at(-1)?.search,
      ).toEqual({
        q: specialQuery,
        page: 2,
        limit: 5,
        resource: 'HttpBins',
        filters: { 'metadata.namespace': 'team-b' },
        fields: 'metadata.name,metadata.namespace',
      });
    }
  });

  test('resets pagination on search, tab, limit and clear while preserving core and unrelated node parameters', async ({
    page,
    portalBackend,
  }) => {
    const retained = { namespace: 'team-a', '~other': 'preserved' };
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?${new URLSearchParams({ ...retained, '~tab': 'all' })}`,
    );
    await expect(searchList.resourceRow('httpbin-001', 'team-a')).toBeVisible();
    await searchList.selectLimit(5);
    await searchList.selectPage(2);
    await expectParams(page, {
      ...retained,
      '~tab': 'all',
      '~limit': '5',
      '~page': '2',
    });

    await searchList.search('httpbin');
    await expectParams(page, {
      ...retained,
      '~tab': 'all',
      '~limit': '5',
      '~q': 'httpbin',
    });
    await searchList.selectPage(2);
    await searchList.tab('Team B', 6).click();
    await expectParams(page, {
      ...retained,
      '~tab': 'team-b',
      '~limit': '5',
      '~q': 'httpbin',
    });
    await expect(searchList.resourceRow('httpbin-002', 'team-b')).toBeVisible();

    await searchList.selectPage(2);
    await searchList.clearSearchIcon.click();
    await expectParams(page, { ...retained, '~tab': 'team-b', '~limit': '5' });
    await expect(searchList.searchInput.locator('input')).toHaveValue('');
    await searchList.selectPage(2);
    await searchList.selectLimit(10);
    await expectParams(page, { ...retained, '~tab': 'team-b', '~limit': '10' });
    await expect(searchList.resourceRow('httpbin-012', 'team-b')).toBeVisible();
    expect(
      portalBackend
        .requestsTo('searchResources')
        .filter((request) => request.search?.limit !== 1)
        .at(-1)?.search,
    ).toEqual({
      q: '*',
      page: 1,
      limit: 10,
      resource: 'HttpBins',
      filters: { 'metadata.namespace': 'team-b' },
      fields: 'metadata.name,metadata.namespace',
    });
  });

  test('uses defaults for invalid pagination and tab without rewriting canonical node parameters', async ({
    page,
    portalBackend,
  }) => {
    const retained = { namespace: 'team-b', '~other': 'preserved' };
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?${new URLSearchParams({ ...retained, '~page': '0', '~limit': '3', '~tab': 'unknown' })}`,
    );
    await expectParams(page, { ...retained, '~tab': 'all' });
    await expect(searchList.resourceRow('httpbin-012', 'team-b')).toBeVisible();
    await expect(searchList.itemsPerPage).toHaveText('20');
    await expect(searchList.tab('All', 12)).toHaveAttribute(
      'aria-selected',
      'true',
    );

    const beforeReload = portalBackend.requestsTo('searchResources').length;
    await page.reload();
    await expect(searchList.resourceRow('httpbin-012', 'team-b')).toBeVisible();
    await expect(searchList.tab('Team B', 6)).toBeVisible();
    await expectParams(page, { ...retained, '~tab': 'all' });
    expect(
      portalBackend.requestsTo('searchResources').slice(beforeReload),
    ).toHaveLength(4);
  });
});

test.describe('search list sorting', () => {
  let searchList: SearchListPage;

  test.beforeEach(async ({ page, portalBackend }) => {
    const portalShell = new PortalShell(page);
    const accountsList = new AccountsListPage(page);
    const dashboard = new AccountDashboardPage(page);
    searchList = new SearchListPage(page);
    portalBackend.respondToAccountEntityConfig(
      selectedAccount,
      restMocks.accountEntityConfigWithDashboardAndSearch,
    );
    portalBackend.respondToSearch(searchMocks.httpBinsWithTwelveSearchResults);

    await portalShell.open();
    await expect(page).toHaveURL(OverviewPage.path);
    await portalShell.navigationItem(AccountsListPage.navigation).click();
    await accountsList.openAccount(selectedAccount);
    await expect(dashboard.field('spec.displayName')).toContainText(
      `Display name of ${selectedAccount}`,
    );
    await expect
      .poll(() => portalShell.renderedViews())
      .toEqual([AccountDashboardPage.viewName]);
    await portalShell.navigationItem(SearchListPage.httpBinsNavigation).click();
    await expect(searchList.resourceRow('httpbin-001', 'team-a')).toBeVisible();
  });

  test('shows the tab counts and a filled sort dialog after navigating from the account dashboard', async () => {
    await expect(searchList.tab('All', 12)).toBeVisible();
    await expect(searchList.tab('Team A', 6)).toBeVisible();
    await expect(searchList.tab('Team B', 6)).toBeVisible();

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await expect(
      searchList.sortDialog.locator('ui5-list[sort-by] ui5-li'),
    ).toHaveCount(3);
  });

  test('sends fields on result and count requests when unsorted, with no sort and no interactive header', async ({
    page,
    portalBackend,
  }) => {
    const resultRequests = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1);
    const lastResult = resultRequests.at(-1)!;
    expect(lastResult.search?.fields).toBe('metadata.name,metadata.namespace');
    expect(lastResult.search?.sort).toBeUndefined();
    expect(lastResult.search?.ascending).toBeUndefined();

    // No interactive Name header when unsorted
    const nameHeader = page
      .getByTestId('search-list-table')
      .locator('[data-testid="generic-table-header-metadata.name"]');
    await expect(nameHeader).not.toHaveAttribute('interactive');
    await expect(nameHeader).not.toHaveAttribute('aria-haspopup');
  });

  test('gear button opens the sort settings dialog — Name Descending confirms, URL and row order update', async ({
    page,
    portalBackend,
  }) => {
    // The dialog tests below dispatch ui5Confirm/ui5Close for brevity; the
    // real dialog interaction is covered by the direct-link test.

    await expect(searchList.sortSettingsButton).toBeVisible();

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();

    await page.evaluate(() => {
      const tableEl = document.querySelector('mfp-declarative-table');
      const vsd = tableEl?.shadowRoot?.querySelector(
        '[data-testid="generic-table-sort-settings-dialog"]',
      );
      if (!vsd) throw new Error('VSD element not found');
      const sortByItem = document.createElement('span');
      sortByItem.setAttribute('data-property', 'metadata.name');
      vsd.dispatchEvent(
        new CustomEvent('ui5Confirm', {
          detail: { sortByItem, sortDescending: true },
          bubbles: true,
        }),
      );
    });

    // After sort, first row should be httpbin-012 (Name descending)
    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toContainText('httpbin-012');

    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.sort).toBe('metadata.name');
    expect(lastResult.search?.ascending).toBe('false');
    expect(lastResult.search?.fields).toBe('metadata.name,metadata.namespace');
    expect(lastResult.search?.page).toBe(1);

    const nameHeader = page
      .getByTestId('search-list-table')
      .locator('[data-testid="generic-table-header-metadata.name"]');
    await expect(nameHeader).toHaveAttribute('interactive', '');

    const nsHeader = page
      .getByTestId('search-list-table')
      .locator('[data-testid="generic-table-header-metadata.namespace"]');
    await expect(nsHeader).not.toHaveAttribute('interactive');

    await expect(page).toHaveURL(
      (url) =>
        url.searchParams.get('~sort') === 'metadata.name' &&
        url.searchParams.get('~ascending') === 'false',
    );
  });

  test('dialog OK applies the chosen sort and Escape discards unconfirmed changes', async ({
    page,
    portalBackend,
  }) => {
    const resultRequests = () =>
      portalBackend
        .requestsTo('searchResources')
        .filter((r) => r.search?.limit !== 1);
    const sortOrder = searchList.sortDialog.locator(
      'ui5-list[sort-order] ui5-li',
    );
    const sortBy = searchList.sortDialog.locator('ui5-list[sort-by] ui5-li');
    const firstRow = searchList.table.locator(
      '[data-testid="generic-table-row-0"]',
    );
    await page.goto(SearchListPage.httpBinsPath(selectedAccount));
    await expect(searchList.resourceRow('httpbin-001', 'team-a')).toBeVisible();

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await expect(sortBy).toHaveCount(3);
    await sortOrder.nth(1).click();
    await sortBy.nth(1).click();
    await searchList.sortDialog
      .locator('ui5-button', { hasText: 'OK' })
      .click();

    await expect(firstRow).toContainText('httpbin-012');
    const sorted = resultRequests().at(-1)!;
    expect(sorted.search?.sort).toBe('metadata.name');
    expect(sorted.search?.ascending).toBe('false');

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await sortOrder.nth(0).click();
    await sortBy.nth(2).click();
    await page.keyboard.press('Escape');
    await searchList.waitForSortDialogClosed();

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await expect(sortOrder.nth(1)).toHaveAttribute('selected', '');
    await expect(sortBy.nth(1)).toHaveAttribute('selected', '');
    const countBeforeOk = resultRequests().length;
    await searchList.sortDialog
      .locator('ui5-button', { hasText: 'OK' })
      .click();
    await searchList.waitForSortDialogClosed();
    await expect(firstRow).toContainText('httpbin-012');
    expect(resultRequests()).toHaveLength(countBeforeOk);
  });

  test('header menu on the sorted column switches direction to ascending', async ({
    page,
    portalBackend,
  }) => {
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?~sort=metadata.name&~ascending=false`,
    );

    const nameHeader = page
      .getByTestId('search-list-table')
      .locator('[data-testid="generic-table-header-metadata.name"]');
    await expect(nameHeader).toHaveAttribute('interactive', '');
    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toContainText('httpbin-012');

    await nameHeader.click();

    const ascendingItem = page.locator(
      '[data-testid="generic-table-sort-ascending"]',
    );
    await expect(ascendingItem).toBeVisible();
    await ascendingItem.click();

    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toContainText('httpbin-001');

    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.ascending).toBe('true');
  });

  test('dialog Cancel closes the dialog without emitting a sort request', async ({
    page,
    portalBackend,
  }) => {
    const dispatchClose = () =>
      page.evaluate(() => {
        const tableEl = document.querySelector('mfp-declarative-table');
        const vsd = tableEl?.shadowRoot?.querySelector(
          '[data-testid="generic-table-sort-settings-dialog"]',
        );
        vsd?.dispatchEvent(new Event('ui5Close', { bubbles: true }));
      });

    const countBefore = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1).length;

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await dispatchClose();
    await searchList.waitForSortDialogClosed();

    expect(
      portalBackend
        .requestsTo('searchResources')
        .filter((r) => r.search?.limit !== 1).length,
    ).toBe(countBefore);

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await dispatchClose();
    await searchList.waitForSortDialogClosed();
    expect(
      portalBackend
        .requestsTo('searchResources')
        .filter((r) => r.search?.limit !== 1).length,
    ).toBe(countBefore);
  });

  test('dialog re-created after close: new element when sortSettingsOpen is reset', async ({
    page,
    portalBackend: _portalBackend,
  }) => {
    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();

    await searchList.sortDialog.evaluate((el) => {
      (el as HTMLElement & Record<string, unknown>)['__marker'] = 'original';
    });

    await page.evaluate(() => {
      const tableEl = document.querySelector('mfp-declarative-table');
      const vsd = tableEl?.shadowRoot?.querySelector(
        '[data-testid="generic-table-sort-settings-dialog"]',
      );
      vsd?.dispatchEvent(new Event('ui5Close', { bubbles: true }));
    });
    await searchList.waitForSortDialogClosed();

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();

    const marker = await searchList.sortDialog.evaluate(
      (el) => (el as HTMLElement & Record<string, unknown>)['__marker'],
    );
    expect(marker).toBeUndefined();
  });

  test('Not Sorted clears the sort, keeps fields in the request, and removes URL params', async ({
    page,
    portalBackend,
  }) => {
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?~sort=metadata.name&~ascending=false`,
    );
    const nameHeader = page
      .getByTestId('search-list-table')
      .locator('[data-testid="generic-table-header-metadata.name"]');
    await expect(nameHeader).toHaveAttribute('interactive', '');
    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toContainText('httpbin-012');

    await searchList.sortSettingsButton.click();
    await searchList.waitForSortDialog();
    await page.evaluate(() => {
      const tableEl = document.querySelector('mfp-declarative-table');
      const vsd = tableEl?.shadowRoot?.querySelector(
        '[data-testid="generic-table-sort-settings-dialog"]',
      );
      if (!vsd) throw new Error('VSD not found');
      const noneItem = document.createElement('span');
      vsd.dispatchEvent(
        new CustomEvent('ui5Confirm', {
          detail: { sortByItem: noneItem, sortDescending: false },
          bubbles: true,
        }),
      );
    });

    await expect(page).toHaveURL(
      (url) =>
        !url.searchParams.has('~sort') && !url.searchParams.has('~ascending'),
    );

    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.sort).toBeUndefined();
    expect(lastResult.search?.fields).toBe('metadata.name,metadata.namespace');
  });

  test('tab switch resets the sort: request unsorted, URL and header indicator cleared', async ({
    page,
    portalBackend,
  }) => {
    // Start with Name Descending applied via URL
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?~sort=metadata.name&~ascending=false`,
    );
    const nameHeader = page
      .getByTestId('search-list-table')
      .locator('[data-testid="generic-table-header-metadata.name"]');
    await expect(nameHeader).toHaveAttribute('interactive', '');

    // Switch to Team B tab
    await searchList.tab('Team B', 6).click();
    // Wait for the table to reload
    await expect(searchList.resourceRow('httpbin-002', 'team-b')).toBeVisible();

    // Sort must be cleared: no sort in last request
    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.sort).toBeUndefined();
    expect(lastResult.search?.ascending).toBeUndefined();
    expect(lastResult.search?.fields).toBe('metadata.name,metadata.namespace');

    // URL must not carry sort params
    await expect(page).toHaveURL(
      (url) =>
        !url.searchParams.has('~sort') && !url.searchParams.has('~ascending'),
    );

    // Name header must no longer be interactive
    await expect(nameHeader).not.toHaveAttribute('interactive');
  });

  test('sort survives navigating to page 2', async ({
    page,
    portalBackend,
  }) => {
    // Name Descending with limit 5 → page 2 starts at httpbin-007
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?~sort=metadata.name&~ascending=false&~limit=5`,
    );
    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toContainText('httpbin-012');

    await searchList.selectPage(2);

    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toContainText('httpbin-007');

    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.sort).toBe('metadata.name');
    expect(lastResult.search?.ascending).toBe('false');
    expect(lastResult.search?.page).toBe(2);
  });

  test('deep link with ~sort and ~ascending=false applies sort from the first request', async ({
    page,
    portalBackend,
  }) => {
    // Record how many result requests exist before this test navigates
    const beforeCount = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1).length;

    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?~sort=metadata.namespace&~ascending=false`,
    );

    await expect(
      page
        .getByTestId('search-list-table')
        .locator('[data-testid="generic-table-row-0"]'),
    ).toBeVisible();

    // First result request after navigation must carry the sort from the URL
    const firstResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .slice(beforeCount)[0];
    expect(firstResult.search?.sort).toBe('metadata.namespace');
    expect(firstResult.search?.ascending).toBe('false');
  });

  test('invalid ~sort param is ignored', async ({ page, portalBackend }) => {
    await page.goto(
      `${SearchListPage.httpBinsPath(selectedAccount)}?~sort=unknown.field`,
    );

    await expect(searchList.resourceRow('httpbin-001', 'team-a')).toBeVisible();

    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.sort).toBeUndefined();
  });

  test('widgets node has no gear button, and its requests carry fields but no sort', async ({
    page,
    portalBackend,
  }) => {
    portalBackend.respondToAccountEntityConfig(
      selectedAccount,
      restMocks.accountEntityConfigWithSearchList,
    );
    portalBackend.respondToSearch(searchMocks.resultsWithTwoWidgets);

    await page.goto(SearchListPage.path(selectedAccount));
    await expect(searchList.table).toBeVisible();

    // No gear button for widgets
    await expect(searchList.sortSettingsButton).toHaveCount(0);

    const lastResult = portalBackend
      .requestsTo('searchResources')
      .filter((r) => r.search?.limit !== 1)
      .at(-1)!;
    expect(lastResult.search?.fields).toBe('metadata.name,spec.description');
    expect(lastResult.search?.sort).toBeUndefined();
  });
});

async function expectParams(
  page: Page,
  params: Record<string, string>,
): Promise<void> {
  await expect(page).toHaveURL(
    (url) =>
      JSON.stringify(Object.fromEntries([...url.searchParams].sort())) ===
      JSON.stringify(Object.fromEntries(Object.entries(params).sort())),
  );
}
