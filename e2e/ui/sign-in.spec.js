const { test, expect } = require('@playwright/test');
const { menu, openForm, tab } = require('./helpers');

const signedOut = { cookies: [], origins: [] };
const emailField = (page) => page.getByLabel('Email');
const passwordField = (page) => page.getByLabel('Password', { exact: true });
const showPassword = (page) => page.getByRole('button', { name: 'Show password' });
const hidePassword = (page) => page.getByRole('button', { name: 'Hide password' });
const signInButton = (page) => page.getByRole('button', { name: 'Sign in' });
const loginMessage = (page) => page.locator('.login__message');
const authUrl = '**/api/collections/users/auth-with-password';

// Counts sign-in requests, and stops them from reaching the server.
async function countSignIns(page) {
  const requests = { sent: 0 };
  await page.route(authUrl, (route) => {
    requests.sent += 1;
    return route.abort();
  });
  return requests;
}

async function signIn(page, password = process.env.E2E_PASSWORD) {
  await emailField(page).fill(process.env.E2E_EMAIL);
  await passwordField(page).fill(password);
  await signInButton(page).click();
}

test.describe('Sign-in: signing in and out', () => {
  test.describe('signed out', () => {
    test.use({ storageState: signedOut });

    test('SI-01: Show sign-in screen', async ({ page }) => {
      await page.goto('/');

      await expect(emailField(page)).toBeVisible();
      await expect(passwordField(page)).toBeVisible();
      await expect(signInButton(page)).toBeVisible();
      await expect(page.locator('.login__version')).toHaveText(/^v\d+\.\d+\.\d+$/);
      await expect(page.getByRole('button', { name: 'Menu' })).toHaveCount(0);
      await expect(page.getByRole('article')).toHaveCount(0);
    });

    test('SI-02: Sign in', async ({ page }) => {
      await page.goto('/');

      await signIn(page);

      await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
      await expect(tab(page, 'All')).toBeVisible();
      await expect(emailField(page)).toHaveCount(0);
    });

    test('SI-06: Drop a rejected saved sign-in', async ({ page }) => {
      const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
      const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp: 4102444800, id: 'unknown', type: 'auth' })}.invalid`;
      await page.addInitScript((saved) => {
        window.localStorage.setItem('pocketbase_auth', JSON.stringify({ token: saved, record: { id: 'unknown' } }));
      }, token);

      await page.goto('/');

      await expect(emailField(page)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Menu' })).toHaveCount(0);
    });
  });

  test.describe('password box', () => {
    test.use({ storageState: signedOut });

    test('SI-07: Show and hide password', async ({ page }) => {
      const requests = await countSignIns(page);
      await page.goto('/');
      await emailField(page).fill('dev@localhost.test');
      await passwordField(page).fill('typed-text');
      await expect(passwordField(page)).toHaveAttribute('type', 'password');
      await expect(showPassword(page).locator('use')).toHaveAttribute('href', 'icons.svg#eye');

      await showPassword(page).click();

      await expect(passwordField(page)).toHaveAttribute('type', 'text');
      await expect(passwordField(page)).toHaveValue('typed-text');
      await expect(hidePassword(page).locator('use')).toHaveAttribute('href', 'icons.svg#eye-off');

      await hidePassword(page).click();

      await expect(passwordField(page)).toHaveAttribute('type', 'password');
      await expect(passwordField(page)).toHaveValue('typed-text');
      await expect(showPassword(page).locator('use')).toHaveAttribute('href', 'icons.svg#eye');
      expect(requests.sent).toBe(0);
    });

    test('SI-08: Toggle password by keyboard', async ({ page }) => {
      const requests = await countSignIns(page);
      await page.goto('/');
      await emailField(page).fill('dev@localhost.test');
      await passwordField(page).fill('typed-text');

      await page.keyboard.press('Tab');
      await expect(showPassword(page)).toBeFocused();
      await page.keyboard.press('Enter');

      await expect(passwordField(page)).toHaveAttribute('type', 'text');
      await expect(hidePassword(page)).toBeFocused();

      await page.keyboard.press('Space');

      await expect(passwordField(page)).toHaveAttribute('type', 'password');
      await expect(passwordField(page)).toHaveValue('typed-text');
      expect(requests.sent).toBe(0);
    });
  });

  test('SI-03: Stay signed in on reload', async ({ page }) => {
    await page.goto('/');
    await expect(tab(page, 'All')).toBeVisible();

    await page.reload();

    await expect(tab(page, 'All')).toBeVisible();
    await expect(emailField(page)).toHaveCount(0);
  });

  test('SI-04: Sign out', async ({ page }) => {
    await page.goto('/');
    await openForm(page);

    await menu(page).getByRole('button', { name: 'Sign out' }).click();

    await expect(emailField(page)).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
    await page.reload();
    await expect(emailField(page)).toBeVisible();
  });

  test('SI-05: Sign out other tabs', async ({ page, context }) => {
    await page.goto('/');
    await expect(tab(page, 'All')).toBeVisible();
    const other = await context.newPage();
    await other.goto('/');
    await expect(tab(other, 'All')).toBeVisible();

    await page.getByRole('button', { name: 'Menu' }).click();
    await menu(page).getByRole('button', { name: 'Sign out' }).click();

    await expect(emailField(other)).toBeVisible();
    await other.close();
  });
});

test.describe('Sign-in: when it fails', () => {
  test.describe('signed out', () => {
    test.use({ storageState: signedOut });

    test.beforeEach(async ({ page }) => {
      await page.goto('/');
    });

    test('SI-10: Report wrong password', async ({ page }) => {
      await signIn(page, 'not-the-password');

      await expect(loginMessage(page)).toHaveText('Email or password is incorrect.');
      await expect(emailField(page)).toBeVisible();
    });

    test('SI-12: Report unreachable server', async ({ page }) => {
      await page.route(authUrl, (route) => route.abort());

      await signIn(page);

      await expect(loginMessage(page)).toHaveText("Can't reach the server.");
    });

    test('SI-13: Report server failure', async ({ page }) => {
      await page.route(authUrl, (route) => route.fulfill({ status: 500, json: { status: 500, message: 'Failed.', data: {} } }));

      await signIn(page);

      await expect(loginMessage(page)).toHaveText("Couldn't sign in. Try again.");
    });

    test('SI-14: Flag empty fields', async ({ page }) => {
      let sent = 0;
      await page.route(authUrl, (route) => {
        sent += 1;
        return route.continue();
      });

      await signInButton(page).click();

      await expect(page.locator('#login-email:invalid')).toHaveCount(1);
      expect(sent).toBe(0);
    });

    // Last, because it leaves the server refusing sign-ins for a few seconds.
    test('SI-11: Report too many attempts', async ({ page }) => {
      const tooMany = 'Too many attempts. Wait a few seconds.';
      for (let attempt = 0; attempt < 6; attempt++) {
        await signIn(page, 'not-the-password');
        await expect(loginMessage(page)).not.toHaveText('');
        if ((await loginMessage(page).textContent()) === tooMany) break;
      }

      await expect(loginMessage(page)).toHaveText(tooMany);
    });
  });

  test('SI-15: Retry after links fail to load', async ({ page }) => {
    const isList = (url) => url.pathname === '/api/collections/links/records';
    await page.route(isList, (route) => route.abort());
    await page.goto('/');

    await expect(page.getByText("Couldn't load your links.")).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();

    await page.unroute(isList);
    await page.getByRole('button', { name: 'Try again' }).click();

    await expect(tab(page, 'All')).toBeVisible();
    await expect(page.getByText("Couldn't load your links.")).toBeHidden();
  });
});
