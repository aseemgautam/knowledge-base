const { test, expect } = require('@playwright/test');
const { addLink, card, categorySelect, countIn, details, openButton, tab, unique } = require('./helpers');

async function save(page) {
  await details(page).getByRole('button', { name: 'Save' }).click();
  await expect(details(page).getByText('Saved.')).toBeVisible();
}

async function close(page) {
  await details(page).getByRole('button', { name: 'Close details' }).click();
  await expect(details(page)).toBeHidden();
}

test.describe('Link details: changing the category', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(tab(page, 'All')).toBeVisible();
  });

  test('LD-01: Move link to another category', async ({ page }) => {
    const title = unique('LD-01');
    await addLink(page, title, 'Skills');
    const skills = await countIn(page, 'Skills');
    const practices = await countIn(page, 'Best Practices');

    await openButton(page, title).click();
    await expect(categorySelect(page).locator('option:checked')).toHaveText('Skills');
    await categorySelect(page).selectOption({ label: 'Best Practices' });
    await expect(details(page).getByText('Unsaved changes')).toBeVisible();
    await save(page);

    await expect(details(page).locator('.label')).toHaveText('Best Practices');
    await expect(tab(page, 'Skills')).toHaveText(`Skills (${skills - 1})`);
    await expect(tab(page, 'Best Practices')).toHaveText(`Best Practices (${practices + 1})`);

    await page.reload();
    await tab(page, 'Best Practices').click();
    await expect(card(page, title)).toBeVisible();
    await tab(page, 'Skills').click();
    await expect(card(page, title)).toHaveCount(0);
  });

  test('LD-02: Close without saving', async ({ page }) => {
    const title = unique('LD-02');
    await addLink(page, title, 'Skills');

    await openButton(page, title).click();
    await categorySelect(page).selectOption({ label: 'Orchestration' });
    await close(page);

    await expect(card(page, title).locator('.label')).toHaveText('Skills');
    await openButton(page, title).click();
    await expect(categorySelect(page).locator('option:checked')).toHaveText('Skills');
    await expect(details(page).getByText('Unsaved changes')).toBeHidden();
  });

  test('LD-03: Focus next card after a move', async ({ page }) => {
    const older = unique('LD-03 older');
    const newer = unique('LD-03 newer');
    await addLink(page, older, 'Skills');
    await addLink(page, newer, 'Skills');
    await tab(page, 'Skills').click();

    await openButton(page, newer).click();
    await categorySelect(page).selectOption({ label: 'Orchestration' });
    await save(page);
    await close(page);

    await expect(card(page, newer)).toHaveCount(0);
    await expect(openButton(page, older)).toBeFocused();
  });

  test('LD-04: Focus Menu after the last move', async ({ page }) => {
    const title = unique('LD-04');
    await addLink(page, title, 'Skills');
    await tab(page, 'Skills').click();
    await page.getByRole('searchbox').fill(title);
    await expect(page.getByRole('article')).toHaveCount(1);

    await openButton(page, title).click();
    await categorySelect(page).selectOption({ label: 'Orchestration' });
    await save(page);
    await close(page);

    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('LD-05: Keep category changed elsewhere', async ({ page, context }) => {
    const title = unique('LD-05');
    await addLink(page, title, 'Skills');
    await openButton(page, title).click();

    const other = await context.newPage();
    await other.goto('/');
    await openButton(other, title).click();
    await categorySelect(other).selectOption({ label: 'Orchestration' });
    await save(other);
    await other.close();

    await details(page).getByLabel('Notes').fill('Written in the first tab');
    await save(page);

    await expect(details(page).locator('.label')).toHaveText('Orchestration');
    await expect(categorySelect(page).locator('option:checked')).toHaveText('Orchestration');
    await expect(details(page).getByText('Unsaved changes')).toBeHidden();
  });
});

test.describe('Link details: removing', () => {
  test('LD-07: Remove a link', async ({ page }) => {
    await page.goto('/');
    const older = unique('LD-07 older');
    const newer = unique('LD-07 newer');
    await addLink(page, older, 'Skills');
    await addLink(page, newer, 'Skills');

    await openButton(page, newer).click();
    await details(page).getByRole('button', { name: 'Remove link' }).click();

    await expect(details(page)).toBeHidden();
    await expect(card(page, newer)).toHaveCount(0);
    await expect(openButton(page, older)).toBeFocused();
  });
});
