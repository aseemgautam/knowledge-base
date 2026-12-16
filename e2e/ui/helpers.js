const { expect } = require('@playwright/test');

const dialog = (page, name) => page.getByRole('dialog', { name });
const menu = (page) => dialog(page, 'Menu');
const details = (page) => dialog(page, 'Link details');
const categorySelect = (page) => details(page).getByLabel('Category');
const card = (page, title) => page.getByRole('article').filter({ hasText: title });
const openButton = (page, title) => page.getByRole('button', { name: title, exact: true });
const tab = (page, category) => page.getByRole('button', { name: new RegExp(`^${category} \\(\\d+\\)$`) });
const addButton = (page) => menu(page).getByRole('button', { name: 'Add link' });

const countIn = async (page, category) =>
  Number((await tab(page, category).textContent()).match(/\((\d+)\)/)[1]);

// Unique, so that a retry or an earlier test's links never clash.
const unique = (label) => `${label} ${Date.now()}`;

// One address per test. The API tests use fixed addresses, so these must never be the same.
const uniqueUrl = (label) => `https://ui.example.com/${label.toLowerCase().replace(/\W+/g, '-')}-${Date.now()}`;

const LABELS = { title: 'Title', summary: 'Summary', description: 'Description', notes: 'Notes' };

// Fills only the fields given. Typing is not needed, so a long text goes in at once.
async function fillForm(page, values) {
  const form = menu(page);
  if ('url' in values) await form.getByLabel('URL', { exact: true }).fill(values.url);
  for (const [name, label] of Object.entries(LABELS)) {
    if (name in values) await form.getByLabel(label).fill(values[name]);
  }
  if ('category' in values) await form.getByLabel('Category').selectOption({ label: values.category });
}

// Opens the menu once the links have loaded, because the button ignores clicks until then.
async function openForm(page) {
  await page.getByRole('button', { name: 'Menu' }).click();
  // The menu moves focus to its close button when it opens. Typing before that would lose keys.
  await expect(menu(page).getByRole('button', { name: 'Close menu' })).toBeFocused();
  await expect(addButton(page)).not.toHaveAttribute('aria-disabled', 'true');
}

async function addLink(page, title, category) {
  await page.getByRole('button', { name: 'Menu' }).click();
  await fillForm(page, { url: uniqueUrl(title), title, summary: 'A link to move', category });
  await addButton(page).click();
  await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
  await menu(page).getByRole('button', { name: 'Close menu' }).click();
  await expect(menu(page)).toBeHidden();
}

module.exports = {
  addButton, addLink, card, categorySelect, countIn, details, dialog, fillForm, menu, openButton, openForm, tab,
  unique, uniqueUrl,
};
