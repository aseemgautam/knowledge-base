const { test, expect, records } = require('./helpers');

test.describe('Link details: server rules', () => {
  test('LD-06: Change only the category', async ({ kb }) => {
    const first = await kb.category('Skills');
    const second = await kb.category('Orchestration');
    const created = await kb.addLink({ url: `https://example.com/ld-06-${Date.now()}`, category: first.id });
    const { id } = await created.json();
    const update = (data) => kb.owner.patch(`${records('links')}/${id}`, data);

    const moved = await update({ category: second.id });
    expect(moved.ok()).toBe(true);
    expect((await moved.json()).category).toBe(second.id);

    for (const data of [{ url: 'https://example.com/other' }, { title: 'Other' }, { summary: 'Other' }]) {
      expect((await update(data)).status(), Object.keys(data)[0]).toBe(404);
    }
  });
});
