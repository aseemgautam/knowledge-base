const { spawn, execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomBytes } = require('node:crypto');

const BASE = 'http://127.0.0.1:8191';
const PB_DIR = join(__dirname, '..', 'pocketbase');

module.exports = async function globalSetup() {
  const dir = mkdtempSync(join(tmpdir(), 'kb-e2e-'));
  // Hex, because a password that starts with "-" would be read as an option by the command below.
  const admin = { email: 'e2e-admin@localhost.test', password: randomBytes(18).toString('hex') };
  const owner = { email: 'dev@localhost.test', password: randomBytes(18).toString('hex') };

  const bin = join(PB_DIR, 'pocketbase');
  // Without these, PocketBase looks for the folders next to the temp data folder and finds none.
  const common = [
    '--dir', dir,
    '--migrationsDir', join(PB_DIR, 'pb_migrations'),
    '--hooksDir', join(PB_DIR, 'pb_hooks'),
  ];
  execFileSync(bin, ['superuser', 'create', admin.email, admin.password, ...common], { cwd: PB_DIR, stdio: 'ignore' });

  // The shell may hold the owner's GitHub token, and the tests must never send it to GitHub.
  const env = { ...process.env, GITHUB_TOKEN: '' };
  // --hooksWatch=false: PocketBase restarts when it sees a hook file change, and some machines report
  // a change every 30 seconds with no edit. A restart in the middle of a test fails it.
  const server = spawn(bin, ['serve', '--http', '127.0.0.1:8191', '--hooksWatch=false', ...common,
    '--publicDir', join(PB_DIR, 'pb_public')], { cwd: PB_DIR, env, stdio: 'ignore' });

  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }

  const auth = await fetch(`${BASE}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: admin.email, password: admin.password }),
  }).then((r) => r.json());

  const res = await fetch(`${BASE}/api/collections/users/records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth.token },
    body: JSON.stringify({ ...owner, passwordConfirm: owner.password }),
  });
  if (!res.ok) throw new Error(`Could not create the test owner: ${res.status}`);

  // The API tests use this to do what only a superuser may, and to clean up.
  process.env.E2E_ADMIN_TOKEN = auth.token;
  process.env.E2E_EMAIL = owner.email;
  process.env.E2E_PASSWORD = owner.password;

  return async () => {
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  };
};