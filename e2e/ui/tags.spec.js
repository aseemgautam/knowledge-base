const { test, expect } = require('@playwright/test');
const {
  addButton, addLink, card, categorySelect, details, dialog, fillForm, menu, openButton, openForm, tab, unique, uniqueUrl,
} = require('./helpers');

const manager = (page) => dialog(page, 'Manage tags');
const row = (page, name) => manager(page).getByRole('listitem').filter({ hasText: name });
const chip = (page, name) => page.getByRole('group', { name: 'Filter by tag' }).getByRole('button', { name });
const tagsOn = (page, title) => card(page, title).locator('.tag');

async function openManager(page, category = 'Skills') {
  await tab(page, category).click();
  await page.getByRole('button', { name: 'Manage tags' }).click();
  await expect(manager(page).getByRole('button', { name: 'Close tags' })).toBeFocused();
}

async function closeManager(page) {
  await manager(page).getByRole('button', { name: 'Close tags' }).click();
  await expect(manager(page)).toBeHidden();
}

async function typeTag(page, name) {
  await manager(page).getByLabel('New tag').fill(name);
  await manager(page).getByRole('button', { name: 'Add' }).click();
}

async function addTags(page, ...names) {
  await openManager(page);
  for (const name of names) {
    await typeTag(page, name);
    await expect(row(page, name)).toBeVisible();
  }
  await closeManager(page);
}

async function addTaggedLink(page, title, tags) {
  await openForm(page);
  await fillForm(page, { url: uniqueUrl(title), title, summary: 'A tagged link', category: 'Skills' });
  for (const name of tags) await menu(page).getByLabel(name).check();
  await addButton(page).click();
  await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
  await menu(page).getByRole('button', { name: 'Close menu' }).click();
  await expect(menu(page)).toBeHidden();
}

async function save(page) {
  await details(page).getByRole('button', { name: 'Save' }).click();
  await expect(details(page).getByText('Saved.')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(tab(page, 'All')).toBeVisible();
});

test.describe('Tags: managing', () => {
  test('TG-20: Add a tag to a category', async ({ page }) => {
    const name = unique('TG-20');
    await openManager(page);
    await expect(manager(page).getByRole('heading')).toHaveText('Tags in Skills');
    await typeTag(page, name);

    await expect(row(page, name)).toContainText('0 links');
    await expect(manager(page).getByLabel('New tag')).toHaveValue('');
    await closeManager(page);
    await expect(chip(page, `${name} (0)`)).toBeVisible();

    await page.reload();
    await tab(page, 'Skills').click();
    await expect(chip(page, `${name} (0)`)).toBeVisible();
    await tab(page, 'Orchestration').click();
    await expect(chip(page, `${name} (0)`)).toBeHidden();
  });

  test('TG-21: Report a name already used', async ({ page }) => {
    const name = unique('TG-21');
    await addTags(page, name);
    await openManager(page, 'Orchestration');
    await typeTag(page, name.toUpperCase());

    await expect(manager(page).getByText('There is already a tag with that name. Names are shared by all categories.'))
      .toBeVisible();
    await expect(manager(page).getByLabel('New tag')).toHaveValue(name.toUpperCase());
  });

  test('TG-22: Ask for a name', async ({ page }) => {
    await openManager(page);
    await typeTag(page, '   ');

    await expect(manager(page).getByText('Enter a name for the tag.')).toBeVisible();
    await expect(manager(page).getByLabel('New tag')).toBeFocused();
  });

  test('TG-23: Rename a tag', async ({ page }) => {
    const before = unique('TG-23 before');
    const after = unique('TG-23 after');
    const title = unique('TG-23 link');
    await addTags(page, before);
    await addTaggedLink(page, title, [before]);

    await openManager(page);
    await row(page, before).getByRole('button', { name: 'Rename' }).click();
    const field = manager(page).getByLabel('Tag name');
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(before);
    await field.fill(after);
    await field.press('Enter');

    await expect(row(page, after).getByRole('button', { name: 'Rename' })).toBeFocused();
    await closeManager(page);
    await expect(chip(page, `${after} (1)`)).toBeVisible();
    await expect(tagsOn(page, title)).toHaveText([after]);
  });

  test('TG-24: Delete a tag', async ({ page }) => {
    const gone = unique('TG-24 gone');
    const kept = unique('TG-24 kept');
    const title = unique('TG-24 link');
    await addTags(page, gone, kept);
    await addTaggedLink(page, title, [gone, kept]);

    await openManager(page);
    await row(page, gone).getByRole('button', { name: 'Delete' }).click();
    await expect(manager(page).getByText(`Delete “${gone}”? It comes off 1 link. Nothing else is deleted.`)).toBeVisible();
    await manager(page).getByRole('button', { name: 'Delete tag' }).click();

    await expect(row(page, gone)).toHaveCount(0);
    await closeManager(page);
    await expect(chip(page, `${gone} (1)`)).toBeHidden();
    await expect(tagsOn(page, title)).toHaveText([kept]);
  });

  test('TG-25: Cancel deleting a tag', async ({ page }) => {
    const name = unique('TG-25');
    await addTags(page, name);

    await openManager(page);
    await row(page, name).getByRole('button', { name: 'Delete' }).click();
    const cancel = manager(page).getByRole('button', { name: 'Cancel' });
    await expect(cancel).toBeFocused();
    await cancel.click();

    await expect(row(page, name).getByRole('button', { name: 'Rename' })).toBeFocused();
    await expect(manager(page).getByText(`Delete “${name}”?`)).toBeHidden();
  });
});

test.describe('Tags: links', () => {
  test('TG-26: Add a link with two tags', async ({ page }) => {
    const first = unique('TG-26 evals');
    const second = unique('TG-26 memory');
    const title = unique('TG-26 link');
    await addTags(page, first, second);
    await addTaggedLink(page, title, [first, second]);

    await expect(tagsOn(page, title)).toHaveText([first, second]);
    await page.reload();
    await expect(tagsOn(page, title)).toHaveText([first, second]);
  });

  test('TG-27: Offer only the tags of the chosen category', async ({ page }) => {
    const name = unique('TG-27');
    await addTags(page, name);

    await openForm(page);
    const box = menu(page).getByLabel(name);
    await expect(box).toBeHidden();
    await fillForm(page, { category: 'Skills' });
    await box.check();
    await fillForm(page, { category: 'Orchestration' });
    await expect(box).toBeHidden();
    await fillForm(page, { category: 'Skills' });
    await expect(box).not.toBeChecked();
  });

  test("TG-28: Change a link's tags", async ({ page }) => {
    const first = unique('TG-28 evals');
    const second = unique('TG-28 memory');
    const title = unique('TG-28 link');
    await addTags(page, first, second);
    await addTaggedLink(page, title, [first]);

    await openButton(page, title).click();
    await expect(details(page).getByLabel(first)).toBeChecked();
    await details(page).getByLabel(first).uncheck();
    await details(page).getByLabel(second).check();
    await expect(details(page).getByText('Unsaved changes')).toBeVisible();
    await save(page);

    await expect(tagsOn(page, title)).toHaveText([second]);
    await page.reload();
    await expect(tagsOn(page, title)).toHaveText([second]);
  });

  test('TG-29: Moving a link takes its tags off', async ({ page }) => {
    const name = unique('TG-29');
    const title = unique('TG-29 link');
    await addTags(page, name);
    await addTaggedLink(page, title, [name]);

    await openButton(page, title).click();
    await categorySelect(page).selectOption({ label: 'Orchestration' });
    await expect(details(page).getByLabel(name)).toBeHidden();
    await categorySelect(page).selectOption({ label: 'Skills' });
    await expect(details(page).getByLabel(name)).toBeChecked();
    await expect(details(page).getByText('Unsaved changes')).toBeHidden();

    await categorySelect(page).selectOption({ label: 'Orchestration' });
    await save(page);
    await expect(tagsOn(page, title)).toHaveCount(0);
    await expect(card(page, title).locator('.label')).toHaveText('Orchestration');
  });
});

test.describe('Tags: filtering', () => {
  test('TG-30: Filter links by a tag', async ({ page }) => {
    const name = unique('TG-30');
    const tagged = unique('TG-30 tagged');
    const plain = unique('TG-30 plain');
    await addTags(page, name);
    await addTaggedLink(page, tagged, [name]);
    await addLink(page, plain, 'Skills');

    await tab(page, 'Skills').click();
    await chip(page, `${name} (1)`).click();
    await expect(chip(page, `${name} (1)`)).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page, tagged)).toBeVisible();
    await expect(card(page, plain)).toBeHidden();

    await chip(page, `${name} (1)`).click();
    await expect(card(page, plain)).toBeVisible();
  });

  test('TG-31: Changing category clears the tag filter', async ({ page }) => {
    const name = unique('TG-31');
    const plain = unique('TG-31 plain');
    await addTags(page, name);
    await addLink(page, plain, 'Skills');

    await tab(page, 'Skills').click();
    await chip(page, `${name} (0)`).click();
    await expect(page.getByText('No links have this tag yet.')).toBeVisible();

    await tab(page, 'All').click();
    await expect(card(page, plain)).toBeVisible();
    await tab(page, 'Skills').click();
    await expect(chip(page, `${name} (0)`)).toHaveAttribute('aria-pressed', 'false');
  });

  test('TG-32: Hide the tag row on All', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Manage tags' })).toBeHidden();
    await tab(page, 'Skills').click();
    await expect(page.getByRole('button', { name: 'Manage tags' })).toBeVisible();
  });
});
