# Knowledge base

One web page for saving links to GitHub libraries and web pages, filed by category.
PocketBase is the only backend. What the app does is described in
[docs/features](docs/features/README.md), and what each file does in the
[code map](docs/code-map.md).

## Pinned versions

| Component | Version | File in `pocketbase/pb_public/` |
| --- | --- | --- |
| PocketBase | 0.42.3 | |
| Alpine.js, CSP build (`@alpinejs/csp`) | 3.17.5 | `vendor/alpine.min.js` |
| Alpine focus plugin (`@alpinejs/focus`) | 3.17.5 | `vendor/alpine-focus.min.js` |
| PocketBase JavaScript SDK (`pocketbase`) | 0.29.0 | `vendor/pocketbase.umd.js` |
| Lucide icons (`lucide-static`) | 1.72.0 | `icons.svg` |
| Node.js, for the tests only | 26.13.1 | |
| Playwright (`@playwright/test`), for the UI and API tests only | 1.65.2 | |

The vendored files are unchanged copies from the npm packages, so the page loads nothing from other
sites. `icons.svg` holds only the icons in use, drawn with a 1.8 line width.

Do not run `./pocketbase update`, which moves off the pinned PocketBase version.

## Setup

PocketBase is published at `ganigeorgiev.com`. The binary is not in git, so download it once into
`pocketbase/`. These commands are for macOS on Apple silicon:

```bash
cd pocketbase
```

```bash
curl -fLO https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v0.42.3/pocketbase_0.42.3_darwin_arm64.zip
```

```bash
echo "232c0d5bbb05185b70eb8b37fa3cd8be0ae9b5ae5cf94cbec6d93f98733e0893  pocketbase_0.42.3_darwin_arm64.zip" | shasum -a 256 -c -
```

Continue only if that prints `OK`.

```bash
unzip pocketbase_0.42.3_darwin_arm64.zip pocketbase && rm pocketbase_0.42.3_darwin_arm64.zip
```

For another platform, change the file name and take its checksum from
[checksums.txt](https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v0.42.3/checksums.txt).

## Environment variables

| Name | Purpose |
| --- | --- |
| `GITHUB_TOKEN` | GitHub token with no permissions, for [GitHub stats](docs/features/github-stats.md) |

Only public data is read, but GitHub requires a token. To create one:

1. On GitHub, select your picture, **Settings**, **Developer settings**, **Personal access tokens**,
   **Tokens (classic)**, **Generate new token (classic)**.
2. Name it, choose an expiry date, tick no boxes, and select **Generate token**.

From the project root, copy the example file, then paste the token after `GITHUB_TOKEN=` in `.env`.
`.env` is never committed.

```bash
cp -n .env.example .env
```

The server reads the token when it starts, so restart it after changing `.env`.

## First run: create your accounts

You need two accounts: a **superuser** for the admin UI, and the single **owner** who signs in to
the app. Run these commands from `pocketbase/`.

If this copy was used for development, its database holds throwaway accounts. Start clean by
deleting `pocketbase/pb_data` and `pocketbase/.dev-credentials`. This erases all local data.

1. Create your superuser. Use a strong password, of at least 8 characters, and keep the single
   quotes around it. The command stays in your shell history, so clear it from there afterwards.

   ```bash
   ./pocketbase superuser create YOUR_EMAIL 'YOUR_PASSWORD'
   ```

2. Start PocketBase, as described under [Run locally](#run-locally). The first run creates the
   database, its collections and the five starting categories.
3. Open <http://127.0.0.1:8090/_/> and sign in as the superuser.
4. Choose **users**, then **New record**. Enter the owner's email and password, then **Create**.

Public sign-up is off, so only a superuser can add users.

## Run locally

From `pocketbase/`, load `.env` and start the server:

```bash
set -a; source ../.env; set +a; ./pocketbase serve
```

| Address | What it is |
| --- | --- |
| <http://127.0.0.1:8090/> | Web app |
| <http://127.0.0.1:8090/_/> | Admin UI |
| <http://127.0.0.1:8090/api/> | REST API |

PocketBase listens on `127.0.0.1` only, so none of these are reachable from other machines. It
restarts itself when it sees a change to a file in `pb_hooks/`.

Sign in to the web app with the owner account, not the superuser.

## Tests

**Unit tests.** From the project root, with Node.js installed (no packages needed):

```bash
node --test
```

**Playwright tests.** UI tests drive the page in Chromium, and API tests call PocketBase directly.
They need the PocketBase program from [Setup](#setup). Install the packages and the browser once:

```bash
npm ci
```

```bash
npx playwright install chromium
```

```bash
npm run e2e
```

To run only one kind, use `npm run e2e:ui` or `npm run e2e:api`.

The tests start their own PocketBase on port 8191 with a temporary data folder and throwaway
accounts, so your server and data are left alone. Playwright and the tests are not part of the
page, which still loads no packages. The test cases are in [docs/tests](docs/tests/).

A passing run of `npm run e2e` keeps no evidence. To keep traces, screenshots and an HTML report:

```bash
npm run e2e:evidence
```

Each such run writes its report to a new folder in `e2e-reports/`, named by date and time. To run
one test case and add its number to the folder name:

```bash
E2E_LABEL=AL-30 npm run e2e:evidence -- -g "AL-30"
```

To open a report, replace `FOLDER_NAME` with a folder from `e2e-reports/`:

```bash
npx playwright show-report e2e-reports/FOLDER_NAME
```

In Claude Code, `/run-and-verify-test-case AL-30` runs the case and saves a `verdict.md` in the report
folder. The `playwright-verifier` agent reviews the test against the test case when the test failed,
or when its test or its row in `docs/tests/` changed since `main`. Otherwise the agent is skipped,
because Playwright's assertions have already checked the result. The check is
`node scripts/changed-cases.mjs AL-30`. Run it on a branch: on `main` itself nothing differs from
`main`, so every case is skipped.

Git ignores `e2e-reports/`. Traces can hold the throwaway account's sign-in data, so check a report
before sharing it.

On GitHub, a push to `main` runs the unit tests and the Playwright tests before deploying, and a
failed Playwright run uploads its report as a workflow artifact.

## Data

- Database changes are applied from `pocketbase/pb_migrations/` when the server starts.
  Changing a collection in the admin UI writes a new migration file there.
- Local data lives in `pocketbase/pb_data/`, which is not committed.

## Security policy

The app runs under this Content-Security-Policy, with no inline code or styles and no requests to
other sites. Alpine's CSP build means `unsafe-eval` is not needed.

```text
default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
```

PocketBase does not send it for the app: the web server will, in the deployment step. Apply it to
the app only. The admin UI under `/_/` sends its own, looser policy and needs that one.

## Browsers and accessibility

The app has been tested only in a Chromium browser. Firefox, Safari and Edge have not been tested.

The page uses labelled controls, keyboard focus handling and visible focus outlines, but no
accessibility check, keyboard-only pass or screen reader test has been completed.
