const { test, expect } = require('@playwright/test');

test.describe('Adding links: field validations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
  });

  test('AL-30: empty form asks for an https address and focuses the URL field', async ({ page }) => {
    const addButton = page.getByRole('button', { name: 'Add link' });
    // The button ignores clicks until the links have loaded.
    await expect(addButton).not.toHaveAttribute('aria-disabled', 'true');

    await addButton.click();

    const error = page.locator('#add-url-error');
    await expect(error).toBeVisible();
    await expect(error).toHaveText('Enter a full address starting with https://.');
    await expect(page.getByLabel('URL', { exact: true })).toBeFocused();
  });
});
