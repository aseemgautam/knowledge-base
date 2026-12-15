const { test, expect } = require('@playwright/test');
const { addButton, card, details, fillForm, menu, openButton, openForm, tab, unique, uniqueUrl } = require('./helpers');

const errorUnder = (page, field) => page.locator(`#add-${field}-error`);
const field = (page, label) => menu(page).getByLabel(label, { exact: label === 'URL' });
const statusUnderButton = (page) => addButton(page).locator('xpath=following-sibling::p[@role="status"]');
const listUrl = (url) => url.pathname === '/api/collections/links/records';
const isCreate = (route) => route.request().method() === 'POST';

// The page is checked, not the server: the request that would add the link never leaves the browser.
async function countCreateRequests(page) {
  const seen = { count: 0 };
  await page.route(listUrl, (route) => {
    if (isCreate(route)) seen.count += 1;
    return route.fallback();
  });
  return seen;
}

async function add(page, values) {
  await fillForm(page, values);
  await addButton(page).click();
}

// Pressing Enter submits the form like the button does. Playwright would not click the button
// while it is aria-disabled, but the page leaves it clickable on purpose, and some cases check that
// a submit does nothing.
const submitWithEnter = (page) => field(page, 'Summary').press('Enter');

test.describe('Adding links: a link that is added', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await openForm(page);
  });

  test('AL-01: Add a link and see it first', async ({ page }) => {
    const title = unique('AL-01');
    await add(page, { url: uniqueUrl(title), title, summary: 'A summary' });

    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
    await expect(page.getByRole('article').first()).toContainText(title);
    await expect(tab(page, 'All')).toHaveAttribute('aria-pressed', 'true');
    await expect(menu(page)).toBeVisible();
  });

  test('AL-02: Fill all fields', async ({ page }) => {
    const title = unique('AL-02');
    await add(page, {
      url: uniqueUrl(title), title, summary: 'A summary', description: 'A longer description',
      notes: 'Some notes', category: 'Skills',
    });
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
    await menu(page).getByRole('button', { name: 'Close menu' }).click();

    await tab(page, 'Skills').click();
    await expect(card(page, title)).toBeVisible();
    await tab(page, 'All').click();
    await expect(card(page, title)).toBeVisible();

    await openButton(page, title).click();
    await expect(details(page).getByLabel('Category').locator('option:checked')).toHaveText('Skills');
    await expect(details(page).getByLabel('Description')).toHaveValue('A longer description');
    await expect(details(page).getByLabel('Notes')).toHaveValue('Some notes');
    await expect(details(page).getByText('A summary')).toBeVisible();
  });

  test('AL-03: Fill only required fields', async ({ page }) => {
    const title = unique('AL-03');
    await add(page, { url: uniqueUrl(title), title, summary: 'A summary' });
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
    await menu(page).getByRole('button', { name: 'Close menu' }).click();

    await expect(card(page, title).locator('.label')).toHaveText('Uncategorised');
    await openButton(page, title).click();
    await expect(details(page).getByLabel('Description')).toHaveValue('');
    await expect(details(page).getByLabel('Notes')).toHaveValue('');
  });

  test('AL-04: Clear search after adding a link', async ({ page }) => {
    const title = unique('AL-04');
    await menu(page).getByRole('button', { name: 'Close menu' }).click();
    await tab(page, 'Skills').click();
    await page.getByRole('searchbox').fill('nothing has this title');
    await expect(page.getByText('No links match your search.')).toBeVisible();

    await openForm(page);
    await add(page, { url: uniqueUrl(title), title, summary: 'A summary' });
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();

    await expect(tab(page, 'All')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('searchbox')).toHaveValue('');
    await expect(card(page, title)).toBeVisible();
  });

  test('AL-05: Reset form after adding', async ({ page }) => {
    const title = unique('AL-05');
    await add(page, {
      url: uniqueUrl(title), title, summary: 'A summary', description: 'Text', notes: 'Text', category: 'Skills',
    });
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();

    for (const label of ['URL', 'Title', 'Summary', 'Description', 'Notes']) {
      await expect(field(page, label), label).toHaveValue('');
    }
    await expect(field(page, 'Category').locator('option:checked')).toHaveText('Uncategorised');
  });

  test('AL-06: Trim spaces around fields', async ({ page }) => {
    const title = unique('AL-06');
    await add(page, { url: `  ${uniqueUrl(title)}  `, title: `  ${title}  `, summary: '  A summary  ' });
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();

    const newest = page.getByRole('article').first();
    expect(await newest.locator('.card__open').textContent()).toBe(title);
    expect(await newest.locator('.card__summary').textContent()).toBe('A summary');
  });

  test('AL-21: Show repo icon and stars', async ({ page }) => {
    const repo = unique('AL-21 repo');
    const web = unique('AL-21 web');
    await add(page, { url: `https://github.com/e2e-${Date.now()}/Repo`, title: repo, summary: 'A repo' });
    await expect(menu(page).getByText(`Added: ${repo}.`)).toBeVisible();
    await add(page, { url: uniqueUrl(web), title: web, summary: 'A page' });
    await expect(menu(page).getByText(`Added: ${web}.`)).toBeVisible();

    await expect(card(page, repo).getByRole('img', { name: 'GitHub repo' })).toBeVisible();
    await expect(card(page, repo).getByText(/stars\)$/)).toBeVisible();
    await expect(card(page, web).getByRole('img', { name: 'Web page' })).toBeVisible();
    await expect(card(page, web).getByText(/stars\)$/)).toBeHidden();
  });
});

test.describe('Adding links: field validations', () => {
  const valid = { title: 'A title', summary: 'A summary' };
  const notAnAddress = 'Enter a full address starting with https://.';
  const invalidAddress = "That address isn't valid.";

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await openForm(page);
  });

  // The message is under the field, the field has focus and is marked invalid, and nothing is saved.
  async function expectUrlProblem(page, message, requests) {
    await expect(errorUnder(page, 'url')).toHaveText(message);
    await expect(field(page, 'URL')).toBeFocused();
    await expect(field(page, 'URL')).toHaveAttribute('aria-invalid', 'true');
    expect(requests.count).toBe(0);
  }

  test('AL-30: Empty form asks for an address', async ({ page }) => {
    await addButton(page).click();

    const error = errorUnder(page, 'url');
    await expect(error).toBeVisible();
    await expect(error).toHaveText(notAnAddress);
    await expect(field(page, 'URL')).toBeFocused();
  });

  test('AL-31: Reject http address', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'http://example.com', ...valid });
    await expectUrlProblem(page, notAnAddress, requests);
  });

  test('AL-32: Reject address without scheme', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'example.com', ...valid });
    await expectUrlProblem(page, notAnAddress, requests);
  });

  test('AL-33: Reject address with a space', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'https://exa mple.com', ...valid });
    await expectUrlProblem(page, invalidAddress, requests);
  });

  test('AL-34: Reject address with a backslash', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'https://example.com\\path', ...valid });
    await expectUrlProblem(page, invalidAddress, requests);
  });

  test('AL-35: Reject user name and password', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'https://user:pass@example.com', ...valid });
    await expectUrlProblem(page, 'Remove the user name and password from the address.', requests);
  });

  test('AL-36: Require a title', async ({ page }) => {
    await add(page, { url: uniqueUrl('AL-36'), summary: 'A summary' });

    await expect(errorUnder(page, 'title')).toHaveText('Enter a title.');
    await expect(field(page, 'Title')).toBeFocused();
  });

  test('AL-37: Require a summary', async ({ page }) => {
    await add(page, { url: uniqueUrl('AL-37'), title: 'A title' });

    await expect(errorUnder(page, 'summary')).toHaveText('Enter a summary.');
    await expect(field(page, 'Summary')).toBeFocused();
  });

  test('AL-38: Reject title of only spaces', async ({ page }) => {
    await add(page, { url: uniqueUrl('AL-38'), title: '     ', summary: 'A summary' });

    await expect(errorUnder(page, 'title')).toHaveText('Enter a title.');
    await expect(field(page, 'Title')).toBeFocused();
  });

  test('AL-39: Report address before title', async ({ page }) => {
    await add(page, { summary: 'A summary' });

    await expect(errorUnder(page, 'url')).toHaveText(notAnAddress);
    await expect(errorUnder(page, 'title')).toHaveText('');
    await expect(field(page, 'URL')).toBeFocused();
  });

  test('AL-40: Keep input after a failure', async ({ page }) => {
    const url = uniqueUrl('AL-40');
    await add(page, { url, summary: 'A summary', notes: 'My notes' });

    await expect(field(page, 'Title')).toHaveAttribute('aria-invalid', 'true');
    await expect(field(page, 'URL')).toHaveValue(url);
    await expect(field(page, 'Summary')).toHaveValue('A summary');
    await expect(field(page, 'Notes')).toHaveValue('My notes');
  });

  test('AL-41: Fix the error and add', async ({ page }) => {
    const title = unique('AL-41');
    await add(page, { url: uniqueUrl(title), summary: 'A summary' });
    await expect(errorUnder(page, 'title')).toHaveText('Enter a title.');

    await add(page, { title });

    await expect(errorUnder(page, 'title')).toHaveText('');
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
  });

  test('AL-50: Reject port above 65535', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'https://example.com:99999', ...valid });
    await expectUrlProblem(page, invalidAddress, requests);
  });

  test('AL-51: Reject address without domain', async ({ page }) => {
    const requests = await countCreateRequests(page);
    await add(page, { url: 'https://', ...valid });
    await expectUrlProblem(page, invalidAddress, requests);
  });
});

test.describe('Adding links: duplicates', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await openForm(page);
  });

  const repo = () => `https://github.com/E2e${Date.now()}/Repo`;

  test('AL-60: Reject duplicate repo in the form', async ({ page }) => {
    const first = unique('AL-60');
    const address = repo();
    await add(page, { url: address, title: first, summary: 'A summary' });
    await expect(menu(page).getByText(`Added: ${first}.`)).toBeVisible();

    await add(page, { url: address.toLowerCase(), title: 'The same repo', summary: 'A summary' });

    await expect(errorUnder(page, 'url')).toHaveText('This link is already saved.');
    await expect(field(page, 'URL')).toBeFocused();
  });

  test('AL-65: Keep list and form after duplicate', async ({ page }) => {
    const first = unique('AL-65 first');
    const second = unique('AL-65 second');
    const address = repo();
    await add(page, { url: address, title: first, summary: 'A summary' });
    await expect(menu(page).getByText(`Added: ${first}.`)).toBeVisible();

    await add(page, { url: address.toLowerCase(), title: second, summary: 'Another summary' });
    await expect(errorUnder(page, 'url')).toHaveText('This link is already saved.');

    await expect(card(page, first)).toHaveCount(1);
    await expect(card(page, second)).toHaveCount(0);
    await expect(field(page, 'URL')).toHaveValue(address.toLowerCase());
    await expect(field(page, 'Title')).toHaveValue(second);
    await expect(field(page, 'Summary')).toHaveValue('Another summary');
  });
});

test.describe('Adding links: form behaviour', () => {
  test('AL-70: Lock form while adding', async ({ page }) => {
    const title = unique('AL-70');
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    const seen = { count: 0 };
    await page.route(listUrl, async (route) => {
      if (!isCreate(route)) return route.fallback();
      seen.count += 1;
      await held;
      return route.continue();
    });
    await page.goto('/');
    await openForm(page);

    await add(page, { url: uniqueUrl(title), title, summary: 'A summary' });

    for (const label of ['URL', 'Title', 'Summary', 'Description', 'Notes']) {
      await expect(field(page, label), label).toHaveJSProperty('readOnly', true);
    }
    await expect(addButton(page)).toHaveAttribute('aria-disabled', 'true');
    await submitWithEnter(page);

    release();
    await expect(menu(page).getByText(`Added: ${title}.`)).toBeVisible();
    expect(seen.count).toBe(1);
    await expect(card(page, title)).toHaveCount(1);
  });

  test('AL-71: Ignore submit before links load', async ({ page }) => {
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    const seen = await countCreateRequests(page);
    await page.route(listUrl, async (route) => {
      if (isCreate(route)) return route.fallback();
      await held;
      return route.continue();
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(menu(page).getByRole('button', { name: 'Close menu' })).toBeFocused();

    await fillForm(page, { url: uniqueUrl('AL-71'), title: 'A title', summary: 'A summary' });
    await submitWithEnter(page);

    await expect(addButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(statusUnderButton(page)).toHaveText('');
    await expect(field(page, 'Title')).toHaveValue('A title');
    expect(seen.count).toBe(0);
    release();
  });

  test('AL-72: List starting categories', async ({ page }) => {
    await page.goto('/');
    await openForm(page);

    const select = field(page, 'Category');
    await expect(select.locator('option')).toHaveText(
      ['Orchestration', 'Context & Memory', 'Skills', 'Best Practices', 'Uncategorised']);
    await expect(select.locator('option:checked')).toHaveText('Uncategorised');
  });

  test('AL-73: Report unreachable server', async ({ page }) => {
    await page.route(listUrl, (route) => (isCreate(route) ? route.abort() : route.fallback()));
    await page.goto('/');
    await openForm(page);

    await add(page, { url: uniqueUrl('AL-73'), title: 'A title', summary: 'A summary' });

    await expect(statusUnderButton(page)).toHaveText("Can't reach the server.");
    await expect(field(page, 'Title')).toHaveValue('A title');
  });

  test('AL-74: Report server failure', async ({ page }) => {
    await page.route(listUrl, (route) =>
      isCreate(route) ? route.fulfill({ status: 500, json: { status: 500, message: 'Failed.', data: {} } }) : route.fallback());
    await page.goto('/');
    await openForm(page);

    await add(page, { url: uniqueUrl('AL-74'), title: 'A title', summary: 'A summary' });

    await expect(statusUnderButton(page)).toHaveText("Couldn't add the link. Try again.");
    await expect(field(page, 'Title')).toHaveValue('A title');
  });

  test('AL-75: Limit title to 120 characters', async ({ page }) => {
    await page.goto('/');
    await openForm(page);

    await field(page, 'Title').pressSequentially('a'.repeat(130));

    expect((await field(page, 'Title').inputValue()).length).toBe(120);
  });
});
