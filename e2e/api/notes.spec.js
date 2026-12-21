const { test, expect, records } = require('./helpers');

const notePath = (id) => `${records('notes')}/${id}`;

async function created(response) {
  expect(response.status()).toBe(200);
  return response.json();
}

async function refusedFor(response, field) {
  expect(response.status()).toBe(400);
  expect((await response.json()).data[field]).toBeDefined();
}

test.describe('Notes: title and text', () => {
  test('NT-01: Add a note', async ({ kb }) => {
    const { id } = await created(await kb.addNote({ title: '  Compacting early  ', text: '  First.\n\nSecond.  ' }));
    expect(await kb.note(id)).toMatchObject({
      title: 'Compacting early',
      text: 'First.\n\nSecond.',
      source: '',
      tags: [],
      category: (await kb.category('Uncategorised')).id,
    });
  });

  test('NT-02: Refuse a note with no title', async ({ kb }) => {
    await refusedFor(await kb.addNote({ title: '   ' }), 'title');
  });

  test('NT-03: Refuse a note with no text', async ({ kb }) => {
    await refusedFor(await kb.addNote({ text: ' \n ' }), 'text');
  });

  test('NT-04: Limit the title to 120 characters', async ({ kb }) => {
    await created(await kb.addNote({ title: 'a'.repeat(120) }));
    await refusedFor(await kb.addNote({ title: 'a'.repeat(121) }), 'title');
  });

  test('NT-05: Limit the text to 10,000 characters', async ({ kb }) => {
    await created(await kb.addNote({ text: 'a'.repeat(10000) }));
    await refusedFor(await kb.addNote({ text: 'a'.repeat(10001) }), 'text');
  });
});

test.describe('Notes: source address', () => {
  test('NT-06: Tidy the source address', async ({ kb }) => {
    const { id } = await created(await kb.addNote({ source: '  https://Example.COM:443/thread/  ' }));
    expect((await kb.note(id)).source).toBe('https://example.com/thread');
  });

  test('NT-07: Refuse a bad source address', async ({ kb }) => {
    const cases = [
      ['http://example.com', 'validation_not_https'],
      ['https://exa mple.com', 'validation_invalid_url'],
      ['https://user:secret@example.com', 'validation_url_has_password'],
    ];
    for (const [source, code] of cases) {
      const response = await kb.addNote({ source });
      expect(response.status(), source).toBe(400);
      expect((await response.json()).data.source.code, source).toBe(code);
    }
  });

  test('NT-08: Allow two notes from one source', async ({ kb }) => {
    const source = 'https://example.com/nt-08';
    await created(await kb.addNote({ source }));
    await created(await kb.addNote({ source }));
  });
});

test.describe('Notes: changing and removing', () => {
  test('NT-09: Edit a note', async ({ kb }) => {
    const { id } = await created(await kb.addNote({ source: 'https://example.com/nt-09' }));
    const changed = await kb.owner.patch(notePath(id), { title: 'New title', text: 'New text', source: '' });
    expect(changed.status()).toBe(200);
    expect(await kb.note(id)).toMatchObject({ title: 'New title', text: 'New text', source: '' });
  });

  test('NT-10: Refuse a note tag from another category', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const other = await kb.category('Orchestration');
    const tag = await created(await kb.addTag({ name: 'NT-10', category: skills.id }));
    const tags = [tag.id];
    const message = 'Choose tags from the same category.';

    const refused = await kb.addNote({ category: other.id, tags });
    expect(refused.status()).toBe(400);
    expect((await refused.json()).data.tags.message).toBe(message);

    const { id } = await created(await kb.addNote({ category: skills.id, tags }));
    const moved = await kb.owner.patch(notePath(id), { category: other.id });
    expect(moved.status()).toBe(400);
    expect((await moved.json()).data.tags.message).toBe(message);

    expect((await kb.owner.patch(notePath(id), { category: other.id, tags: [] })).status()).toBe(200);
  });

  test('NT-11: Remove a note', async ({ kb }) => {
    const { id } = await created(await kb.addNote({}));
    expect((await kb.owner.delete(notePath(id))).status()).toBe(204);
    expect((await kb.owner.get(notePath(id))).status()).toBe(404);
  });
});

test.describe('Notes: access', () => {
  test('NT-12: Refuse signed-out access to notes', async ({ kb }) => {
    const { id } = await created(await kb.addNote({ title: 'NT-12' }));
    const { anonymous } = kb;

    expect((await (await anonymous.get(records('notes'))).json()).items).toEqual([]);
    expect((await anonymous.get(notePath(id))).status()).toBe(404);
    expect((await kb.addNote({}, anonymous)).status()).toBe(400);
    expect((await anonymous.patch(notePath(id), { title: 'Changed' })).status()).toBe(404);
    expect((await anonymous.delete(notePath(id))).status()).toBe(404);
    expect((await kb.note(id)).title).toBe('NT-12');
  });
});
