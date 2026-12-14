const { test, expect } = require('@playwright/test');

const dialog = (page, name) => page.getByRole('dialog', { name });
const details = (page) => dialog(page, 'Link details');
const categorySelect = (page) => details(page).getByLabel('Category');
const card = (page, title) => page.getByRole('article').filter({ hasText: title });
const openButton = (page, title) => page.getByRole('button', { name: title, exact: true });
const tab = (page, category) => page.getByRole('button', { name: new RegExp(`^${category} \\(\\d+\\)$`) });

const countIn = async (page, category) =>
  Number((await tab(page, category).textContent()).match(/\((\d+)\)/)[1]);

// Unique, so that a retry or an earlier test's links never clash.
const unique = (label) => `${label} ${Date.now()}`;

async function addLink(page, title, category) {
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = dialog(page, 'Menu');
  await menu.getByLabel('URL', { exact: true }).fill(`https://example.com/${encodeURIComponent(title)}`);
  await menu.getByLabel('Title').fill(title);
  await menu.getByLabel('Summary').fill('A link to move');
  await menu.getByLabel('Category').selectOption({ label: category });
  await menu.getByRole('button', { name: 'Add link' }).click();
  await expect(menu.getByText(`Added: ${title}.`)).toBeVisible();
  await menu.getByRole('button', { name: 'Close menu' }).click();
  await expect(menu).toBeHidden();
}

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

  test('LD-01: a saved category moves the link and is still there after a reload', async ({ page }) => {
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

  test('LD-02: closing without saving keeps the old category', async ({ page }) => {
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

  test('LD-03: focus moves to the card that takes the place of a moved one', async ({ page }) => {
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

  test('LD-04: focus moves to Menu when the last card shown is moved', async ({ page }) => {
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

  test('LD-05: saving notes keeps a category changed in another tab', async ({ page, context }) => {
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

  test('LD-06: the server changes a category but not the url, title or summary', async ({ page, request }) => {
    const token = await page.evaluate(() => JSON.parse(localStorage.getItem('pocketbase_auth')).token);
    const headers = { Authorization: token };
    const records = (collection) => `/api/collections/${collection}/records`;

    const { items } = await (await request.get(records('categories'), { headers })).json();
    const [first, second] = items;
    const created = await request.post(records('links'), {
      headers,
      data: { url: `https://example.com/ld-06-${Date.now()}`, title: 'LD-06', summary: 'Rules', category: first.id },
    });
    const { id } = await created.json();
    const update = (data) => request.patch(`${records('links')}/${id}`, { headers, data });

    const moved = await update({ category: second.id });
    expect(moved.ok()).toBe(true);
    expect((await moved.json()).category).toBe(second.id);

    for (const data of [{ url: 'https://example.com/other' }, { title: 'Other' }, { summary: 'Other' }]) {
      expect((await update(data)).status(), Object.keys(data)[0]).toBe(404);
    }
  });
});

test.describe('Link details: removing', () => {
  test('LD-07: focus moves to the card that takes the place of a removed one', async ({ page }) => {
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
