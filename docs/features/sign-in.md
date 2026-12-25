# Sign-in

## Purpose

Keeps your links private: only signed-in users can see or change them.

## How it behaves

**Signing in and out**

- A signed-out visitor sees only the sign-in screen, which asks for an email and password and shows
  the app's version, such as `v1.0.0`.
- The password is hidden as you type. The eye icon in the password box shows it, and pressing it again hides it. What you typed stays.
- There is no public sign-up. A superuser creates the owner's account in the admin UI (see the
  [project README](../../README.md)).
- A sign-in is kept in the browser, lasts 5 days and is renewed each time you open the app.
- **Menu**, then **Sign out**, clears the loaded links and returns to the sign-in screen. Other open
  tabs sign out too.
- The app has no screen for changing or resetting a password. A superuser can change it in the admin
  UI.

**Who can do what**

The app is meant for one owner. Every account under **users** sees and changes the same links.

| Action | Signed out | Signed in | Superuser |
|---|---|---|---|
| Read links and categories | No | Yes | Yes |
| Add and remove links | No | Yes | Yes |
| Change a category, description or notes | No | Yes | Yes |
| Read, add, change and remove notes | No | Yes | Yes |
| Read, add, rename and remove tags | No | Yes | Yes |
| Change a URL, title or summary of a saved link | No | No | Yes |
| Set stats by hand | No | No | Yes |
| Start a stats update | No | Yes | Yes |
| Add, change or delete categories | No | No | Yes |

The server enforces these rules, so they apply to direct API calls too.

**Rate limits**

PocketBase's rate limiting is on. For example, it allows 2 sign-in attempts in 3 seconds.

## What happens when it fails

| Message or problem | Reason |
|---|---|
| "Email or password is incorrect." | The server refused the details |
| "Too many attempts. Wait a few seconds." | The rate limit was reached |
| "Can't reach the server." | The app got no reply |
| "Couldn't sign in. Try again." | Any other failure |

- If a field is empty or the email is badly formed, the browser asks you to correct it.
- If the server no longer accepts a saved sign-in, the sign-in screen returns when you open the app
  or try to change something.
- If your links can't be loaded for another reason, you stay signed in and the page says
  "Couldn't load your links."

## Where the code is

| File (under `pocketbase/`) | What it does |
|---|---|
| `pb_migrations/1795777137_init.js`, `pb_migrations/1797427371_add_tags_and_notes.js` | Access rules, sign-up off and rate limiting on |
| `pb_public/js/components/login.js` | The sign-in form |
| `pb_public/js/api.js` | Signing in and out, and renewal |
| `pb_public/js/utils.js` | The sign-in messages |
| `e2e/ui/sign-in.spec.js`, `e2e/api/sign-in.spec.js` (project root) | Browser and API tests, for the [test cases](../tests/sign-in.tests.md) |
| `pb_public/js/store.js` | Clears or loads data when the sign-in changes |
| `pb_public/index.html` | The sign-in screen |
| `pb_public/js/version.js` | The version number |
