import { test, expect } from '@playwright/test'

test('login page loads', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/log-in`)
  await expect(page).toHaveURL(/\/log-in(\?|$)/)
  // Be robust to site-wide title; assert form presence instead
  const form = page.locator('form')
  await expect(form).toBeVisible({ timeout: 10000 })
  // And at least one input should be present
  await expect(page.locator('input').first()).toBeVisible()
})
