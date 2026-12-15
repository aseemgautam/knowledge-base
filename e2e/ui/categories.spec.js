const { test, expect } = require('@playwright/test');

test('CA-10: Show category tabs', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.tabs .tab')).toHaveText([
    /^All \(\d+\)$/,
    /^Orchestration \(\d+\)$/,
    /^Context & Memory \(\d+\)$/,
    /^Skills \(\d+\)$/,
    /^Best Practices \(\d+\)$/,
    /^Uncategorised \(\d+\)$/,
  ]);
});
