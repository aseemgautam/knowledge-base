const { test, expect, records } = require('./helpers');

const tagPath = (id) => `${records('tags')}/${id}`;
const linkPath = (id) => `${records('links')}/${id}`;
const address = (id) => `https://example.com/${id}-${Date.now()}`;

async function created(response) {
  expect(response.status()).toBe(200);
  return response.json();
}

async function refusedFor(response, field) {
  expect(response.status()).toBe(400);
  expect((await response.json()).data[field]).toBeDefined();
}

async function refusedAsOtherCategory(response) {
  expect(response.status()).toBe(400);
  expect((await response.json()).data.tags).toEqual({
    code: 'validation_tag_category',
    message: 'Choose tags from the same category.',
  });
}

test.describe('Tags: names and categories', () => {
  test('TG-01: Create a tag', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const tag = await created(await kb.addTag({ name: '  TG-01 evals  ', category: skills.id }));
    expect(await kb.tag(tag.id)).toMatchObject({ name: 'TG-01 evals', category: skills.id });
  });

  test('TG-02: Refuse a blank name', async ({ kb }) => {
    const skills = await kb.category('Skills');
    await refusedFor(await kb.addTag({ name: '   ', category: skills.id }), 'name');
  });

  test('TG-03: Limit the name to 80 characters', async ({ kb }) => {
    const skills = await kb.category('Skills');
    await created(await kb.addTag({ name: 'a'.repeat(80), category: skills.id }));
    await refusedFor(await kb.addTag({ name: 'b'.repeat(81), category: skills.id }), 'name');
  });

  test('TG-04: Refuse a duplicate name', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const other = await kb.category('Orchestration');
    await created(await kb.addTag({ name: 'TG-04 memory', category: skills.id }));
    await refusedFor(await kb.addTag({ name: 'tg-04 MEMORY', category: skills.id }), 'name');
    await refusedFor(await kb.addTag({ name: 'TG-04 memory', category: other.id }), 'name');
  });

  test('TG-05: Refuse a tag with no category', async ({ kb }) => {
    await refusedFor(await kb.addTag({ name: 'TG-05' }), 'category');
  });

  test('TG-06: Rename a tag', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const { id } = await created(await kb.addTag({ name: 'TG-06 before', category: skills.id }));
    expect((await kb.owner.patch(tagPath(id), { name: 'TG-06 after' })).status()).toBe(200);
    expect((await kb.tag(id)).name).toBe('TG-06 after');
  });

  test("TG-07: Refuse changing a tag's category", async ({ kb }) => {
    const skills = await kb.category('Skills');
    const other = await kb.category('Orchestration');
    const { id } = await created(await kb.addTag({ name: 'TG-07', category: skills.id }));

    for (const who of [kb.owner, kb.admin]) {
      const response = await who.patch(tagPath(id), { category: other.id });
      expect(response.status()).toBe(400);
      expect((await response.json()).message).toBe("A tag's category cannot be changed.");
    }
    expect((await kb.tag(id)).category).toBe(skills.id);
  });
});

test.describe('Tags: links', () => {
  test('TG-08: Tag a link', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const evals = await created(await kb.addTag({ name: 'TG-08 evals', category: skills.id }));
    const memory = await created(await kb.addTag({ name: 'TG-08 memory', category: skills.id }));
    const tags = [evals.id, memory.id];
    const link = await created(await kb.addLink({ url: address('tg-08'), category: skills.id, tags }));
    expect((await kb.link(link.id)).tags).toEqual(tags);

    expect((await kb.owner.patch(linkPath(link.id), { tags: [memory.id] })).status()).toBe(200);
    expect((await kb.link(link.id)).tags).toEqual([memory.id]);

    expect((await kb.owner.patch(linkPath(link.id), { tags: [] })).status()).toBe(200);
    expect((await kb.link(link.id)).tags).toEqual([]);
  });

  test('TG-09: Refuse a link tag from another category', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const other = await kb.category('Orchestration');
    const own = await created(await kb.addTag({ name: 'TG-09 own', category: skills.id }));
    const foreign = await created(await kb.addTag({ name: 'TG-09 foreign', category: other.id }));
    const tags = [own.id, foreign.id];

    await refusedAsOtherCategory(await kb.addLink({ url: address('tg-09-new'), category: skills.id, tags }));

    const link = await created(await kb.addLink({ url: address('tg-09'), category: skills.id, tags: [own.id] }));
    await refusedAsOtherCategory(await kb.owner.patch(linkPath(link.id), { tags }));
    expect((await kb.link(link.id)).tags).toEqual([own.id]);
  });

  test('TG-10: Clear the tags to move a link', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const other = await kb.category('Orchestration');
    const tag = await created(await kb.addTag({ name: 'TG-10', category: skills.id }));
    const link = await created(await kb.addLink({ url: address('tg-10'), category: skills.id, tags: [tag.id] }));

    await refusedAsOtherCategory(await kb.owner.patch(linkPath(link.id), { category: other.id }));
    expect(await kb.link(link.id)).toMatchObject({ category: skills.id, tags: [tag.id] });

    expect((await kb.owner.patch(linkPath(link.id), { category: other.id, tags: [] })).status()).toBe(200);
    expect(await kb.link(link.id)).toMatchObject({ category: other.id, tags: [] });
  });

  test('TG-14: Limit a link to 20 tags', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const tags = [];
    for (let i = 1; i <= 21; i++) {
      tags.push((await created(await kb.addTag({ name: `TG-14 ${i}`, category: skills.id }))).id);
    }
    await created(await kb.addLink({ url: address('tg-14'), category: skills.id, tags: tags.slice(0, 20) }));
    await refusedFor(await kb.addLink({ url: address('tg-14-over'), category: skills.id, tags }), 'tags');
  });
});

test.describe('Tags: deleting', () => {
  test('TG-11: Delete a tag', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const gone = await created(await kb.addTag({ name: 'TG-11 gone', category: skills.id }));
    const kept = await created(await kb.addTag({ name: 'TG-11 kept', category: skills.id }));
    const tags = [gone.id, kept.id];
    const link = await created(await kb.addLink({ url: address('tg-11'), category: skills.id, tags }));
    const note = await created(await kb.addNote({ category: skills.id, tags }));

    expect((await kb.owner.delete(tagPath(gone.id))).status()).toBe(204);

    expect(await kb.link(link.id)).toMatchObject({ category: skills.id, tags: [kept.id] });
    expect(await kb.note(note.id)).toMatchObject({ category: skills.id, tags: [kept.id] });
  });

  test('TG-12: Move tags when a category is deleted', async ({ kb }) => {
    const category = await created(await kb.addCategory({ name: `TG-12 ${Date.now()}`, color: 'teal', sort_order: 50 }));
    const first = await created(await kb.addTag({ name: 'TG-12 first', category: category.id }));
    const second = await created(await kb.addTag({ name: 'TG-12 second', category: category.id }));
    const tags = [first.id, second.id];
    const link = await created(await kb.addLink({ url: address('tg-12'), category: category.id, tags }));
    const note = await created(await kb.addNote({ category: category.id, tags }));
    const untagged = await created(await kb.addNote({ category: category.id }));

    expect((await kb.admin.delete(`${records('categories')}/${category.id}`)).status()).toBe(204);

    const fallback = (await kb.category('Uncategorised')).id;
    for (const id of tags) expect((await kb.tag(id)).category).toBe(fallback);
    expect(await kb.link(link.id)).toMatchObject({ category: fallback, tags });
    expect(await kb.note(note.id)).toMatchObject({ category: fallback, tags });
    expect(await kb.note(untagged.id)).toMatchObject({ category: fallback, tags: [] });
  });
});

test.describe('Tags: access', () => {
  test('TG-13: Refuse signed-out access to tags', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const { id } = await created(await kb.addTag({ name: 'TG-13', category: skills.id }));
    const { anonymous } = kb;

    expect((await (await anonymous.get(records('tags'))).json()).items).toEqual([]);
    expect((await anonymous.get(tagPath(id))).status()).toBe(404);
    expect((await kb.addTag({ name: 'TG-13 anonymous', category: skills.id }, anonymous)).status()).toBe(400);
    expect((await anonymous.patch(tagPath(id), { name: 'Changed' })).status()).toBe(404);
    expect((await anonymous.delete(tagPath(id))).status()).toBe(404);
    expect((await kb.tag(id)).name).toBe('TG-13');
  });
});
