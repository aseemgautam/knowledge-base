const { test, expect } = require('@playwright/test');
const { addLink, card, dialog, openButton, tab, unique } = require('./helpers');

const notePanel = (page) => dialog(page, 'Note');
const manager = (page) => dialog(page, 'Manage tags');
const switchTo = (page, view) => page.getByRole('group', { name: 'Show' }).getByRole('button', { name: view });
const chip = (page, name) => page.getByRole('group', { name: 'Filter by tag' }).getByRole('button', { name });
const tagsOn = (page, title) => card(page, title).locator('.tag');
const newNoteButton = (page) => page.getByRole('button', { name: 'New note' });

async function showNotes(page, category = 'All') {
  await switchTo(page, 'Notes').click();
  await tab(page, category).click();
}

async function closePanel(page) {
  await notePanel(page).getByRole('button', { name: 'Close note' }).click();
  await expect(notePanel(page)).toBeHidden();
}

// Fills only the fields given.
async function fillNote(page, values) {
  const panel = notePanel(page);
  if ('title' in values) await panel.getByLabel('Title').fill(values.title);
  if ('text' in values) await panel.getByLabel('Text').fill(values.text);
  if ('source' in values) await panel.getByLabel('Source address').fill(values.source);
  if ('category' in values) await panel.getByLabel('Category').selectOption({ label: values.category });
}

async function saveNote(page) {
  await notePanel(page).getByRole('button', { name: 'Save' }).click();
}

// Adds a note in the Notes view and closes its panel.
async function addNote(page, { title, text = 'Something worth keeping.', source, category, tags = [] }) {
  await newNoteButton(page).click();
  await expect(notePanel(page).getByRole('button', { name: 'Close note' })).toBeFocused();
  await fillNote(page, { title, text, ...(source && { source }), ...(category && { category }) });
  for (const name of tags) await notePanel(page).getByLabel(name).check();
  await saveNote(page);
  await expect(notePanel(page).getByText('Saved.')).toBeVisible();
  await closePanel(page);
}

async function addTags(page, category, ...names) {
  await tab(page, category).click();
  await page.getByRole('button', { name: 'Manage tags' }).click();
  for (const name of names) {
    await manager(page).getByLabel('New tag').fill(name);
    await manager(page).getByRole('button', { name: 'Add' }).click();
    await expect(manager(page).getByRole('listitem').filter({ hasText: name })).toBeVisible();
  }
  await manager(page).getByRole('button', { name: 'Close tags' }).click();
  await expect(manager(page)).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(tab(page, 'All')).toBeVisible();
});

test.describe('Notes: the view', () => {
  test('NT-20: Switch between links and notes', async ({ page }) => {
    const link = unique('NT-20 link');
    const note = unique('NT-20 note');
    await addLink(page, link, 'Skills');
    await showNotes(page);
    await addNote(page, { title: note, category: 'Skills' });

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Notes');
    await expect(card(page, note)).toBeVisible();
    await expect(card(page, link)).toHaveCount(0);
    await expect(newNoteButton(page)).toBeVisible();

    await switchTo(page, 'Links').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Links');
    await expect(card(page, link)).toBeVisible();
    await expect(card(page, note)).toHaveCount(0);
    await expect(newNoteButton(page)).toBeHidden();
  });

  test('NT-21: Count notes in the tabs', async ({ page }) => {
    const first = unique('NT-21 first');
    await showNotes(page, 'Orchestration');
    const before = Number((await tab(page, 'Orchestration').textContent()).match(/\((\d+)\)/)[1]);
    await addNote(page, { title: first, category: 'Orchestration' });

    await expect(tab(page, 'Orchestration')).toHaveText(`Orchestration (${before + 1})`);
    await switchTo(page, 'Links').click();
    await expect(tab(page, 'Orchestration')).not.toHaveText(`Orchestration (${before + 1})`);
  });

  test('NT-22: Say when there are no notes', async ({ page }) => {
    await showNotes(page);
    await page.getByRole('searchbox').fill(unique('no such note'));
    await expect(page.getByText('No notes match your search.')).toBeVisible();
  });
});

test.describe('Notes: adding', () => {
  test('NT-23: Add a note', async ({ page }) => {
    const title = unique('NT-23');
    await showNotes(page, 'Skills');
    await newNoteButton(page).click();
    await expect(notePanel(page).getByRole('heading')).toHaveText('New note');
    await expect(notePanel(page).getByLabel('Category').locator('option:checked')).toHaveText('Skills');
    await expect(notePanel(page).getByRole('button', { name: 'Remove note' })).toBeHidden();
    await fillNote(page, { title: `  ${title}  `, text: '  First paragraph.\n\nSecond paragraph.  ' });
    await saveNote(page);

    await expect(notePanel(page).getByText('Saved.')).toBeVisible();
    await expect(notePanel(page).getByRole('heading')).toHaveText(title);
    await expect(notePanel(page).getByRole('button', { name: 'Remove note' })).toBeVisible();
    await closePanel(page);
    await expect(page.getByRole('article').first()).toContainText(title);

    await page.reload();
    await switchTo(page, 'Notes').click();
    await expect(card(page, title)).toContainText('First paragraph.');
  });

  test('NT-24: Ask for a title and text', async ({ page }) => {
    await showNotes(page);
    await newNoteButton(page).click();
    await saveNote(page);
    await expect(notePanel(page).getByText('Enter a title.')).toBeVisible();
    await expect(notePanel(page).getByLabel('Title')).toBeFocused();

    await fillNote(page, { title: 'NT-24', text: '   ' });
    await saveNote(page);
    await expect(notePanel(page).getByText('Enter some text.')).toBeVisible();
    await expect(notePanel(page).getByLabel('Text')).toBeFocused();
  });

  test('NT-25: Refuse a bad source address', async ({ page }) => {
    await showNotes(page);
    await newNoteButton(page).click();
    await fillNote(page, { title: 'NT-25', text: 'Text', source: 'http://example.com/thread' });
    await saveNote(page);

    await expect(notePanel(page).getByText('Enter a full address starting with https://.')).toBeVisible();
    await expect(notePanel(page).getByLabel('Source address')).toBeFocused();
    await expect(notePanel(page).getByLabel('Title')).toHaveValue('NT-25');
  });

  test('NT-26: Start in the chosen category', async ({ page }) => {
    await showNotes(page, 'Orchestration');
    await newNoteButton(page).click();
    await expect(notePanel(page).getByLabel('Category').locator('option:checked')).toHaveText('Orchestration');
    await closePanel(page);

    await tab(page, 'All').click();
    await newNoteButton(page).click();
    await expect(notePanel(page).getByLabel('Category').locator('option:checked')).toHaveText('Uncategorised');
  });

  test('NT-27: Show a new note even if it is filtered out', async ({ page }) => {
    const title = unique('NT-27');
    await showNotes(page, 'Skills');
    await page.getByRole('searchbox').fill(unique('nothing like it'));
    await addNote(page, { title, category: 'Orchestration' });

    await expect(page.getByRole('searchbox')).toHaveValue('');
    await expect(tab(page, 'All')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page, title)).toBeVisible();
  });
});

test.describe('Notes: changing and removing', () => {
  test('NT-28: Edit a note', async ({ page }) => {
    const title = unique('NT-28');
    await showNotes(page);
    await addNote(page, { title });

    await openButton(page, title).click();
    await expect(notePanel(page).getByLabel('Title')).toHaveValue(title);
    await notePanel(page).getByLabel('Text').fill('Changed text');
    await notePanel(page).getByLabel('Source address').fill('https://example.com/nt-28');
    await expect(notePanel(page).getByText('Unsaved changes')).toBeVisible();
    await saveNote(page);
    await expect(notePanel(page).getByText('Saved.')).toBeVisible();
    await closePanel(page);

    await expect(card(page, title)).toContainText('Changed text');
    await expect(card(page, title).getByRole('link', { name: 'Open source in new tab' }))
      .toHaveAttribute('href', 'https://example.com/nt-28');
  });

  test('NT-29: Close without saving', async ({ page }) => {
    const title = unique('NT-29');
    await showNotes(page);
    await addNote(page, { title, text: 'Original' });

    await openButton(page, title).click();
    await notePanel(page).getByLabel('Text').fill('Not saved');
    await closePanel(page);

    await expect(card(page, title)).toContainText('Original');
    await openButton(page, title).click();
    await expect(notePanel(page).getByLabel('Text')).toHaveValue('Original');
    await expect(notePanel(page).getByText('Unsaved changes')).toBeHidden();
  });

  test('NT-37: Keep a new note when closed with the button', async ({ page }) => {
    const title = unique('NT-37');
    await showNotes(page, 'Skills');
    await newNoteButton(page).click();
    await fillNote(page, { title, text: 'Not saved yet', source: 'https://example.com/draft', category: 'Orchestration' });
    await closePanel(page);

    await newNoteButton(page).click();
    const panel = notePanel(page);
    await expect(panel.getByLabel('Title')).toHaveValue(title);
    await expect(panel.getByLabel('Text')).toHaveValue('Not saved yet');
    await expect(panel.getByLabel('Source address')).toHaveValue('https://example.com/draft');
    await expect(panel.getByLabel('Category').locator('option:checked')).toHaveText('Orchestration');
  });

  test('NT-38: Keep a new note when closed by tapping outside', async ({ page }) => {
    const title = unique('NT-38');
    await showNotes(page);
    await newNoteButton(page).click();
    await fillNote(page, { title });
    await page.mouse.click(10, 300);
    await expect(notePanel(page)).toBeHidden();

    await newNoteButton(page).click();
    await expect(notePanel(page).getByLabel('Title')).toHaveValue(title);
  });

  test('NT-39: Keep a new note while reading a saved one', async ({ page }) => {
    const saved = unique('NT-39 saved');
    const draft = unique('NT-39 draft');
    await showNotes(page);
    await addNote(page, { title: saved, text: 'Original' });
    await newNoteButton(page).click();
    await fillNote(page, { title: draft });
    await closePanel(page);

    await openButton(page, saved).click();
    await expect(notePanel(page).getByLabel('Title')).toHaveValue(saved);
    await closePanel(page);
    await newNoteButton(page).click();
    await expect(notePanel(page).getByLabel('Title')).toHaveValue(draft);
  });

  test('NT-40: Start an empty note after saving one', async ({ page }) => {
    await showNotes(page);
    await addNote(page, { title: unique('NT-40') });

    await newNoteButton(page).click();
    await expect(notePanel(page).getByLabel('Title')).toHaveValue('');
    await expect(notePanel(page).getByLabel('Text')).toHaveValue('');
  });

  test('NT-30: Remove a note', async ({ page }) => {
    const older = unique('NT-30 older');
    const newer = unique('NT-30 newer');
    await showNotes(page);
    await addNote(page, { title: older });
    await addNote(page, { title: newer });

    await openButton(page, newer).click();
    await notePanel(page).getByRole('button', { name: 'Remove note' }).click();

    await expect(notePanel(page)).toBeHidden();
    await expect(card(page, newer)).toHaveCount(0);
    await expect(openButton(page, older)).toBeFocused();
  });

  test('NT-31: Show no source arrow without a source', async ({ page }) => {
    const title = unique('NT-31');
    await showNotes(page);
    await addNote(page, { title });
    await expect(card(page, title).getByRole('link')).toHaveCount(0);
  });
});

test.describe('Notes: searching', () => {
  test('NT-32: Search the title and the text', async ({ page }) => {
    const byTitle = unique('NT-32 findable-title');
    const byText = unique('NT-32 other');
    const word = `needle${Date.now()}`;
    await showNotes(page);
    await addNote(page, { title: byTitle });
    await addNote(page, { title: byText, text: `Inside the text: ${word}` });

    await page.getByRole('searchbox').fill(word);
    await expect(card(page, byText)).toBeVisible();
    await expect(card(page, byTitle)).toHaveCount(0);

    await page.getByRole('searchbox').fill('findable-title');
    await expect(card(page, byTitle)).toBeVisible();
    await expect(card(page, byText)).toHaveCount(0);
  });
});

test.describe('Notes: tags', () => {
  test('NT-33: Tag a note', async ({ page }) => {
    const first = unique('NT-33 evals');
    const second = unique('NT-33 memory');
    const title = unique('NT-33');
    await addTags(page, 'Skills', first, second);
    await showNotes(page, 'Skills');
    await addNote(page, { title, tags: [first, second] });

    await expect(tagsOn(page, title)).toHaveText([first, second]);
    await openButton(page, title).click();
    await notePanel(page).getByLabel(first).uncheck();
    await saveNote(page);
    await expect(notePanel(page).getByText('Saved.')).toBeVisible();
    await closePanel(page);
    await expect(tagsOn(page, title)).toHaveText([second]);

    await page.reload();
    await switchTo(page, 'Notes').click();
    await expect(tagsOn(page, title)).toHaveText([second]);
  });

  test('NT-34: Moving a note takes its tags off', async ({ page }) => {
    const name = unique('NT-34');
    const title = unique('NT-34 note');
    await addTags(page, 'Skills', name);
    await showNotes(page, 'Skills');
    await addNote(page, { title, tags: [name] });

    await openButton(page, title).click();
    await fillNote(page, { category: 'Orchestration' });
    await expect(notePanel(page).getByLabel(name)).toBeHidden();
    await fillNote(page, { category: 'Skills' });
    await expect(notePanel(page).getByLabel(name)).toBeChecked();
    await expect(notePanel(page).getByText('Unsaved changes')).toBeHidden();

    await fillNote(page, { category: 'Orchestration' });
    await saveNote(page);
    await expect(notePanel(page).getByText('Saved.')).toBeVisible();
    await closePanel(page);
    await tab(page, 'Orchestration').click();
    await expect(tagsOn(page, title)).toHaveCount(0);
  });

  test('NT-35: Keep the tag when switching view', async ({ page }) => {
    const name = unique('NT-35');
    const note = unique('NT-35 note');
    const link = unique('NT-35 link');
    await addTags(page, 'Skills', name);
    await showNotes(page, 'Skills');
    await addNote(page, { title: note, tags: [name] });
    await addNote(page, { title: unique('NT-35 plain') });
    await tab(page, 'Skills').click();
    await switchTo(page, 'Links').click();
    await addLink(page, link, 'Skills');

    await tab(page, 'Skills').click();
    await expect(chip(page, `${name} (0)`)).toBeVisible();
    await chip(page, `${name} (0)`).click();
    await switchTo(page, 'Notes').click();

    await expect(chip(page, `${name} (1)`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(card(page, note)).toBeVisible();
  });

  test('NT-36: Count notes in Manage tags', async ({ page }) => {
    const name = unique('NT-36');
    const note = unique('NT-36 note');
    await addTags(page, 'Skills', name);
    await showNotes(page, 'Skills');
    await addNote(page, { title: note, tags: [name] });

    await tab(page, 'Skills').click();
    await page.getByRole('button', { name: 'Manage tags' }).click();
    const row = manager(page).getByRole('listitem').filter({ hasText: name });
    await expect(row).toContainText('0 links · 1 note');
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(manager(page).getByText(`Delete “${name}”? It comes off 1 note. Nothing else is deleted.`)).toBeVisible();
    await manager(page).getByRole('button', { name: 'Delete tag' }).click();
    await manager(page).getByRole('button', { name: 'Close tags' }).click();

    await expect(card(page, note)).toBeVisible();
    await expect(tagsOn(page, note)).toHaveCount(0);
  });
});
