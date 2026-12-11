// TEMPORARY: manual exploration of the search list sorting. Delete before committing.
import { expect, test } from '../../fixtures/portal-test.ts';
import { restMocks, searchMocks } from '../../mocks/mock-catalog.ts';
import { AccountDashboardPage } from '../../pages/account-dashboard.page.ts';
import { AccountsListPage } from '../../pages/accounts-list.page.ts';
import { OverviewPage } from '../../pages/overview.page.ts';
import { PortalShell } from '../../pages/portal-shell.ts';
import { SearchListPage } from '../../pages/search-list.page.ts';

test('explore search list sorting manually', async ({ page, portalBackend }) => {
  test.setTimeout(0);
  const selectedAccount = 'account-gamma';
  const portalShell = new PortalShell(page);
  const searchList = new SearchListPage(page);
  portalBackend.respondToAccountEntityConfig(
    selectedAccount,
    restMocks.accountEntityConfigWithDashboardAndSearch,
  );
  portalBackend.respondToSearch(searchMocks.httpBinsWithTwelveSearchResults);

  await portalShell.open();
  await expect(page).toHaveURL(OverviewPage.path);
  await portalShell.navigationItem(AccountsListPage.navigation).click();
  await new AccountsListPage(page).openAccount(selectedAccount);
  await expect(
    new AccountDashboardPage(page).field('spec.displayName'),
  ).toBeVisible();
  await portalShell.navigationItem(SearchListPage.httpBinsNavigation).click();
  await expect(searchList.resourceRow('httpbin-001', 'team-a')).toBeVisible();

  await page.pause();
});
