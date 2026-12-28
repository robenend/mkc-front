import { expect, test } from '@playwright/test';

test('home page loads with navigation and giving call to action', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /give/i }).first()).toBeVisible();
  await expect(page.locator('main')).toBeVisible();
});

test('sermon archive search shows an empty state for nonsense', async ({ page }) => {
  await page.goto('/sermons?q=zzzz-no-such-sermon');
  await expect(page.getByText(/no sermons match/i)).toBeVisible();
});

test('site search requires two characters and handles no results', async ({ page }) => {
  await page.goto('/search');
  await expect(page.getByText(/at least two characters/i)).toBeVisible();
  await page.getByLabel('Search the site').fill('zzzz-nothing');
  await page.getByLabel('Search the site').press('Enter');
  await expect(page.getByText(/nothing found/i)).toBeVisible();
});

test('branch list links to a branch page', async ({ page }) => {
  await page.goto('/branches');
  const first = page.getByRole('link', { name: /visit branch page/i }).first();
  test.skip(!(await first.isVisible().catch(() => false)), 'No branches seeded');
  await first.click();
  await expect(page).toHaveURL(/\/branches\/.+/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('prayer form requires consent', async ({ page }) => {
  await page.goto('/prayer');
  await page.getByLabel('Prayer request').fill('Please pray for our family.');
  await page.getByRole('button', { name: /send prayer request/i }).click();
  // Browser validation blocks submission without the consent checkbox.
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('management area redirects to sign in', async ({ page }) => {
  await page.goto('/manage/dashboard');
  await expect(page.getByRole('heading', { name: /staff sign in/i })).toBeVisible();
});
