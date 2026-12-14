const { spawn, execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomBytes } = require('node:crypto');

const BASE = 'http://127.0.0.1:8191';
const PB_DIR = join(__dirname, '..', 'pocketbase');

module.exports = async function globalSetup() {
  const dir = mkdtempSync(join(tmpdir(), 'kb-e2e-'));
  const admin = { email: 'e2e-admin@localhost.test', password: randomBytes(18).toString('base64url') };
  const owner = { email: 'dev@localhost.test', password: randomBytes(18).toString('base64url') };

  const bin = join(PB_DIR, 'pocketbase');
  // Without these, PocketBase looks for the folders next to the temp data folder and finds none.
  const common = [
    '--dir', dir,
    '--migrationsDir', join(PB_DIR, 'pb_migrations'),
    '--hooksDir', join(PB_DIR, 'pb_hooks'),
  ];
  execFileSync(bin, ['superuser', 'create', admin.email, admin.password, ...common], { cwd: PB_DIR, stdio: 'ignore' });

  const server = spawn(bin, ['serve', '--http', '127.0.0.1:8191', ...common, '--publicDir', join(PB_DIR, 'pb_public')], { cwd: PB_DIR, stdio: 'ignore' });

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

  process.env.E2E_EMAIL = owner.email;
  process.env.E2E_PASSWORD = owner.password;

  return async () => {
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  };
};