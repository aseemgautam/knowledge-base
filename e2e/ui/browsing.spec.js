const { test, expect } = require('@playwright/test');
const { menu } = require('./helpers');

const header = (page) => page.getByRole('banner');
const menuButton = (page) => header(page).getByRole('button', { name: 'Menu', exact: true });
const themeButton = (page) => header(page).getByRole('button', { name: 'Toggle dark mode' });
const middle = (box) => box.y + box.height / 2;

test.describe('Browsing: header', () => {
  test('BR-01: Keep header on one row on phones', async ({ page }) => {
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 629 });
      await page.goto('/');
      await expect(menuButton(page)).toBeVisible();

      const name = await header(page).getByText('Knowledge base').boundingBox();
      const buttons = [await menuButton(page).boundingBox(), await themeButton(page).boundingBox()];

      for (const button of buttons) {
        expect(Math.abs(middle(button) - middle(name))).toBeLessThan(2);
        expect(button.width).toBeGreaterThanOrEqual(44);
        expect(button.height).toBeGreaterThanOrEqual(44);
      }
      expect(name.x + name.width).toBeLessThanOrEqual(buttons[0].x);
      expect(buttons[0].x + buttons[0].width).toBeLessThanOrEqual(buttons[1].x);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });

  test('BR-02: Show only the menu icon on phones', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 629 });
    await page.goto('/');

    await expect(menuButton(page)).toBeVisible();
    await expect(menuButton(page).locator('svg')).toBeVisible();
    await expect(menuButton(page).getByText('Menu')).toBeHidden();
    await menuButton(page).click();

    await expect(menu(page)).toBeVisible();
  });

  test('BR-03: Show menu icon and text on larger screens', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    await expect(menuButton(page).locator('svg')).toBeVisible();
    await expect(menuButton(page).getByText('Menu')).toBeVisible();
  });
});
