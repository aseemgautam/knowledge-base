const { test: setup, expect } = require('@playwright/test');

setup('sign in as the owner', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(/email/i).fill(process.env.E2E_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(process.env.E2E_PASSWORD);
  await page.getByRole('button', { name: /sign in/i }).click();
  // Sign out is inside the menu, so the menu button is the sign that the app is showing.
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
  await page.context().storageState({ path: 'e2e/.auth/owner.json' });
});