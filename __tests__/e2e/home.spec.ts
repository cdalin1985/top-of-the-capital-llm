import { test, expect } from '@playwright/test';

test('has title and login form', async ({ page }) => {
  await page.goto('/');

  // Check for the main title
  await expect(page.locator('h1')).toContainText('Top of the Capital');
  
  // Check for the "Sign In" button
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();

  // Check for email input
  await expect(page.getByPlaceholder('you@example.com')).toBeVisible();
});
