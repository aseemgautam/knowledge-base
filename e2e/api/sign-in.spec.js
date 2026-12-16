const { test, expect, records } = require('./helpers');

test.describe('Sign-in: who can do what', () => {
  test('SI-20: Hide data when signed out', async ({ kb }) => {
    await kb.addLink({ url: `https://example.com/si-20-${Date.now()}` });
    for (const collection of ['links', 'categories']) {
      const response = await kb.anonymous.get(records(collection));
      expect(response.status(), collection).toBe(200);
      expect((await response.json()).items, collection).toEqual([]);
    }
  });

  test('SI-21: Refuse changes when signed out', async ({ kb }) => {
    const created = await kb.addLink({ url: `https://example.com/si-21-${Date.now()}` });
    const { id } = await created.json();
    const path = `${records('links')}/${id}`;

    expect((await kb.anonymous.patch(path, { notes: 'Changed' })).status()).toBe(404);
    expect((await kb.anonymous.delete(path)).status()).toBe(404);
    expect((await kb.link(id)).notes).toBe('');
  });

  test('SI-22: Refuse stats set by hand', async ({ kb }) => {
    const refused = await kb.addLink({ url: `https://example.com/si-22-${Date.now()}`, stars: 5 });
    expect(refused.status()).toBe(400);

    const created = await kb.addLink({ url: `https://example.com/si-22b-${Date.now()}` });
    const { id } = await created.json();
    expect((await kb.owner.patch(`${records('links')}/${id}`, { stars: 5 })).status()).toBe(404);
    expect((await kb.link(id)).stars).toBe(0);
  });

  test('SI-23: Refuse owner category changes', async ({ kb }) => {
    const skills = await kb.category('Skills');
    const path = `${records('categories')}/${skills.id}`;

    expect((await kb.owner.post(records('categories'), { name: 'Mine', color: 'red', sort_order: 50 })).status()).toBe(403);
    expect((await kb.owner.patch(path, { name: 'Mine' })).status()).toBe(403);
    expect((await kb.owner.delete(path)).status()).toBe(403);
    expect((await kb.category('Skills')).name).toBe('Skills');
  });

  test('SI-24: Refuse sign-up', async ({ kb }) => {
    const response = await kb.anonymous.post(records('users'),
      { email: 'stranger@localhost.test', password: 'a-long-password', passwordConfirm: 'a-long-password' });
    expect(response.ok()).toBe(false);
  });
});

test.describe('Sign-in: the stats route', () => {
  test('SI-25: Refuse stats update when signed out', async ({ kb }) => {
    expect((await kb.anonymous.post('/api/kb/refresh')).status()).toBe(401);
  });

  test('SI-26: Report missing token, then wait', async ({ kb }) => {
    const first = await kb.owner.post('/api/kb/refresh');
    expect(first.status()).toBe(503);
    expect((await first.json()).message).toBe("The GitHub token isn't set up on the server.");

    const second = await kb.owner.post('/api/kb/refresh');
    expect(second.status()).toBe(429);
    expect((await second.json()).message).toMatch(/^Wait \d+ seconds before refreshing again\.$/);
  });
});
