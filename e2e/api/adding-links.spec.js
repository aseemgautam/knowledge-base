const { test, expect } = require('./helpers');

// Creates a link, then reads it back, so that what the server holds is checked, not only its answer.
async function savedAs(kb, entered, saved, kind) {
  const created = await kb.addLink({ url: entered });
  expect(created.status()).toBe(200);
  const link = await kb.link((await created.json()).id);
  expect({ url: link.url, kind: link.kind }).toEqual({ url: saved, kind });
}

async function refusedWith(response, field, code) {
  expect(response.status()).toBe(400);
  expect((await response.json()).data[field].code).toBe(code);
}

test.describe('Adding links: how addresses are saved', () => {
  test('AL-10: Lower-case scheme and domain', async ({ kb }) => {
    await savedAs(kb, 'HTTPS://Example.COM', 'https://example.com/', 'web');
  });

  test('AL-11: Remove trailing slash from path', async ({ kb }) => {
    await savedAs(kb, 'https://example.com/docs/', 'https://example.com/docs', 'web');
  });

  test('AL-12: Remove standard port', async ({ kb }) => {
    await savedAs(kb, 'https://example.com:443/a', 'https://example.com/a', 'web');
  });

  test('AL-13: Keep non-standard port', async ({ kb }) => {
    await savedAs(kb, 'https://example.com:8080/a', 'https://example.com:8080/a', 'web');
  });

  test('AL-14: Keep query and fragment', async ({ kb }) => {
    await savedAs(kb, 'https://example.com/a?x=1#top', 'https://example.com/a?x=1#top', 'web');
  });

  test('AL-15: Tidy a GitHub repo address', async ({ kb }) => {
    await savedAs(kb, 'https://www.github.com/Owner/Repo.git?tab=readme', 'https://github.com/Owner/Repo', 'github');
  });

  test('AL-16: Remove trailing slash from repo', async ({ kb }) => {
    await savedAs(kb, 'https://github.com/Owner/Repo/', 'https://github.com/Owner/Repo', 'github');
  });

  test('AL-17: Treat repo issues page as web page', async ({ kb }) => {
    await savedAs(kb, 'https://github.com/Owner/Repo/issues', 'https://github.com/Owner/Repo/issues', 'web');
  });

  test('AL-18: Treat GitHub topic as web page', async ({ kb }) => {
    await savedAs(kb, 'https://github.com/topics/ai', 'https://github.com/topics/ai', 'web');
  });

  test('AL-19: Treat GitHub owner as web page', async ({ kb }) => {
    await savedAs(kb, 'https://github.com/Owner', 'https://github.com/Owner', 'web');
  });

  test('AL-20: Keep capitals after the domain', async ({ kb }) => {
    await savedAs(kb, 'https://example.com/Docs', 'https://example.com/Docs', 'web');
  });
});

test.describe('Adding links: duplicates', () => {
  test('AL-61: Reject repo spelled another way', async ({ kb }) => {
    expect((await kb.addLink({ url: 'https://github.com/Owner/Repo' })).status()).toBe(200);
    await refusedWith(await kb.addLink({ url: 'https://www.github.com/Owner/Repo.git' }), 'url', 'validation_not_unique');
  });

  test('AL-62: Reject same page in other capitals', async ({ kb }) => {
    expect((await kb.addLink({ url: 'https://example.com' })).status()).toBe(200);
    await refusedWith(await kb.addLink({ url: 'HTTPS://EXAMPLE.COM/' }), 'url', 'validation_not_unique');
  });

  test('AL-63: Allow different capitals in path', async ({ kb }) => {
    expect((await kb.addLink({ url: 'https://example.com/docs' })).status()).toBe(200);
    expect((await kb.addLink({ url: 'https://example.com/Docs' })).status()).toBe(200);
  });

  test('AL-64: Allow www as a different page', async ({ kb }) => {
    expect((await kb.addLink({ url: 'https://example.com' })).status()).toBe(200);
    expect((await kb.addLink({ url: 'https://www.example.com' })).status()).toBe(200);
  });
});

test.describe('Adding links: server rules', () => {
  test('AL-80: Refuse title over 120 characters', async ({ kb }) => {
    const response = await kb.addLink({ url: 'https://example.com/al-80', title: 'a'.repeat(121) });
    expect(response.status()).toBe(400);
    expect((await response.json()).data.title).toBeDefined();
  });

  test('AL-81: Refuse summary over 200 characters', async ({ kb }) => {
    const response = await kb.addLink({ url: 'https://example.com/al-81', summary: 'a'.repeat(201) });
    expect(response.status()).toBe(400);
    expect((await response.json()).data.summary).toBeDefined();
  });

  test('AL-82: Default category to Uncategorised', async ({ kb }) => {
    const created = await kb.addLink({ url: 'https://example.com/al-82' });
    const link = await kb.link((await created.json()).id);
    expect(link.category).toBe((await kb.category('Uncategorised')).id);
  });

  test('AL-83: Refuse title of only spaces', async ({ kb }) => {
    const response = await kb.addLink({ url: 'https://example.com/al-83', title: '   ' });
    expect(response.status()).toBe(400);
    expect((await response.json()).data.title).toBeDefined();
  });

  test('AL-84: Reject duplicate repo in other capitals', async ({ kb }) => {
    expect((await kb.addLink({ url: 'https://github.com/Owner/Repo' })).status()).toBe(200);
    await refusedWith(await kb.addLink({ url: 'https://github.com/owner/repo' }), 'url', 'validation_not_unique');
  });

  test('AL-85: Refuse http address', async ({ kb }) => {
    await refusedWith(await kb.addLink({ url: 'http://example.com/al-85' }), 'url', 'validation_not_https');
  });

  test('AL-86: Refuse add when signed out', async ({ kb }) => {
    const response = await kb.addLink({ url: 'https://example.com/al-86' }, kb.anonymous);
    expect(response.ok()).toBe(false);
  });
});
