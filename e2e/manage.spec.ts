import { expect, test } from '@playwright/test';

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.describe('management', () => {
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD');

  test('an administrator can draft and publish a sermon', async ({ page }) => {
    await page.goto('/manage/login');
    await page.getByLabel('Email').fill(email!);
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('heading', { name: /welcome/i })).toBeVisible();

    const title = `E2E sermon ${Date.now()}`;
    await page.goto('/manage/sermons/new');
    await page.getByLabel('Title').fill(title);
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page).toHaveURL(/\/manage\/sermons\/(?!new)/);
    await page.getByRole('button', { name: /save and publish now/i }).click();
    await expect(page.getByText('Published', { exact: true })).toBeVisible();

    await page.goto(`/sermons?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole('link', { name: title })).toBeVisible();
  });

  test('a branch administrator cannot see the users section', async ({ page }) => {
    await page.goto('/manage/login');
    await page.getByLabel('Email').fill('branch.admin@example.org');
    await page.getByLabel('Password').fill('sample-password-123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('heading', { name: /welcome/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(0);
  });
});
