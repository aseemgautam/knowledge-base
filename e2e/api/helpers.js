const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const base = require('@playwright/test');

// The sign-in the setup project saved. Reading it avoids another sign-in, which the server rate-limits.
function ownerToken() {
  const { origins } = JSON.parse(readFileSync(join(__dirname, '..', '.auth', 'owner.json'), 'utf8'));
  const stored = origins.flatMap((origin) => origin.localStorage).find((item) => item.name === 'pocketbase_auth');
  return JSON.parse(stored.value).token;
}

const records = (collection) => `/api/collections/${collection}/records`;

// The server limits how fast a client may create records. A test that is told to slow down waits and
// tries again, which keeps the limit on, as it is in production. A 429 with any other message comes
// from the app itself, and a test may want to see it.
async function sendPatiently(request, method, path, options) {
  for (let attempt = 0; ; attempt++) {
    const response = await request.fetch(path, { method, ...options });
    if (response.status() !== 429 || attempt === 20) return response;
    if ((await response.json()).message !== 'Too Many Requests.') return response;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

// Someone calling the API: the owner, a superuser (token given) or a signed-out visitor (no token).
function caller(request, token) {
  const headers = token ? { Authorization: token } : {};
  const send = (method) => (path, data) => sendPatiently(request, method, path, { headers, data });
  return { get: send('GET'), post: send('POST'), patch: send('PATCH'), delete: send('DELETE') };
}

const test = base.test.extend({
  // Everything made through the `add` helpers is removed after the test, even if it fails,
  // because the browser tests count links and categories.
  kb: async ({ request }, use) => {
    const owner = caller(request, ownerToken());
    const admin = caller(request, process.env.E2E_ADMIN_TOKEN);
    const anonymous = caller(request);
    // In the order they are removed: tags after what uses them, and categories last.
    const made = { links: [], notes: [], tags: [], categories: [] };

    const remember = async (response, list) => {
      if (response.ok()) list.push((await response.json()).id);
      return response;
    };

    const kb = {
      owner,
      admin,
      anonymous,
      // Returns the response, so a test can look at a refusal too.
      addLink: async (fields, who = owner) =>
        remember(await who.post(records('links'), { title: 'A test link', summary: 'Made by a test', ...fields }), made.links),
      addNote: async (fields, who = owner) =>
        remember(await who.post(records('notes'), { title: 'A test note', text: 'Made by a test', ...fields }), made.notes),
      addTag: async (fields, who = owner) => remember(await who.post(records('tags'), fields), made.tags),
      addCategory: async (fields) => remember(await admin.post(records('categories'), fields), made.categories),
      category: async (name) => {
        const { items } = await (await owner.get(`${records('categories')}?filter=${encodeURIComponent(`name="${name}"`)}`)).json();
        return items[0];
      },
      // What the server holds now, rather than what the create call answered.
      link: async (id) => (await owner.get(`${records('links')}/${id}`)).json(),
      note: async (id) => (await owner.get(`${records('notes')}/${id}`)).json(),
      tag: async (id) => (await owner.get(`${records('tags')}/${id}`)).json(),
    };

    await use(kb);

    for (const [collection, ids] of Object.entries(made)) {
      for (const id of ids) await admin.delete(`${records(collection)}/${id}`);
    }
  },
});

module.exports = { test, expect: base.expect, records };
