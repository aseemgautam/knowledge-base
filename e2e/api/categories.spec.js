const { test, expect, records } = require('./helpers');

const one = (kb, name) => kb.category(name);
const path = (category) => `${records('categories')}/${category.id}`;

async function refusedWith(response, message) {
  expect(response.status()).toBe(400);
  expect((await response.json()).message).toBe(message);
}

test.describe('Categories: the starting set', () => {
  test('CA-01: List starting categories', async ({ kb }) => {
    const { items } = await (await kb.owner.get(`${records('categories')}?sort=sort_order,name`)).json();
    expect(items.map(({ name, color }) => [name, color])).toEqual([
      ['Orchestration', 'blue'],
      ['Context & Memory', 'purple'],
      ['Skills', 'green'],
      ['Best Practices', 'orange'],
      ['Uncategorised', 'grey'],
    ]);
    expect(items.filter((item) => item.is_system).map((item) => item.name)).toEqual(['Uncategorised']);
  });
});

test.describe('Categories: protecting Uncategorised', () => {
  test('CA-02: Refuse renaming Uncategorised', async ({ kb }) => {
    const system = await one(kb, 'Uncategorised');
    await refusedWith(await kb.admin.patch(path(system), { name: 'Other' }), 'Uncategorised cannot be renamed.');
  });

  test('CA-03: Refuse deleting Uncategorised', async ({ kb }) => {
    const system = await one(kb, 'Uncategorised');
    await refusedWith(await kb.admin.delete(path(system)), 'Uncategorised cannot be deleted.');
    expect(await one(kb, 'Uncategorised')).toBeDefined();
  });

  test('CA-04: Refuse switching is_system off', async ({ kb }) => {
    const system = await one(kb, 'Uncategorised');
    await refusedWith(await kb.admin.patch(path(system), { is_system: false }),
      'The is_system setting of a category cannot be changed.');
  });

  test('CA-05: Refuse switching is_system on', async ({ kb }) => {
    const added = await kb.addCategory({ name: `CA-05 ${Date.now()}`, color: 'red', sort_order: 50 });
    const { id } = await added.json();
    await refusedWith(await kb.admin.patch(`${records('categories')}/${id}`, { is_system: true }),
      'The is_system setting of a category cannot be changed.');
  });

  test('CA-06: Refuse a second is_system category', async ({ kb }) => {
    await refusedWith(await kb.addCategory({ name: `CA-06 ${Date.now()}`, color: 'red', sort_order: 50, is_system: true }),
      'Only Uncategorised can have is_system set.');
  });

  test('CA-07: Allow Uncategorised colour change', async ({ kb }) => {
    const system = await one(kb, 'Uncategorised');
    try {
      const changed = await kb.admin.patch(path(system), { color: 'red', sort_order: 9 });
      expect(changed.status()).toBe(200);
      const saved = await one(kb, 'Uncategorised');
      expect([saved.color, saved.sort_order]).toEqual(['red', 9]);
    } finally {
      await kb.admin.patch(path(system), { color: system.color, sort_order: system.sort_order });
    }
  });
});

test.describe('Categories: other changes', () => {
  test('CA-08: Refuse duplicate category name', async ({ kb }) => {
    const response = await kb.addCategory({ name: 'Skills', color: 'red', sort_order: 50 });
    expect(response.status()).toBe(400);
    expect((await response.json()).data.name).toBeDefined();
  });

  test('CA-09: Move links when a category is deleted', async ({ kb }) => {
    const added = await kb.addCategory({ name: `CA-09 ${Date.now()}`, color: 'teal', sort_order: 50 });
    const category = await added.json();
    const created = await kb.addLink({ url: `https://example.com/ca-09-${Date.now()}`, category: category.id });
    const { id } = await created.json();

    expect((await kb.admin.delete(`${records('categories')}/${category.id}`)).status()).toBe(204);

    expect((await kb.link(id)).category).toBe((await one(kb, 'Uncategorised')).id);
  });
});
