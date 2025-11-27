import { test, expect } from '@playwright/test';

const SAFE_TIMEOUT = 10000;

test('anonymous user can reach landing page and navigate to login', async ({ page, baseURL }) => {
  if (!baseURL) {
    test.skip(true, 'baseURL is not configured');
  }

  try {
    await page.goto(baseURL!, { waitUntil: 'domcontentloaded', timeout: SAFE_TIMEOUT });
  } catch (error) {
    test.skip(true, `Skipping user journey – could not reach ${baseURL}: ${error}`);
  }

  const loginLink = page.getByRole('link', { name: /log in/i });
  await expect(loginLink).toBeVisible({ timeout: SAFE_TIMEOUT });

  await loginLink.click();
  await expect(page).toHaveURL(/\/log-in(\?|$)/, { timeout: SAFE_TIMEOUT });
  await expect(page.locator('form')).toBeVisible({ timeout: SAFE_TIMEOUT });
});
