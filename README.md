# AI knowledge base

One web page for saving links to GitHub libraries and web pages, filed by category.
PocketBase is the only backend. The specification is in [docs/build-prompt.md](docs/build-prompt.md).

You can sign in, browse your links by category, search them, add and remove links, edit their
descriptions and notes, and fetch stars and release dates for GitHub repos.

## Pinned versions

| Component | Version | File in `pocketbase/pb_public/` |
| --- | --- | --- |
| PocketBase | 0.42.3 | |
| Alpine.js, CSP build (`@alpinejs/csp`) | 3.17.5 | `vendor/alpine.min.js` |
| Alpine focus plugin (`@alpinejs/focus`) | 3.17.5 | `vendor/alpine-focus.min.js` |
| PocketBase JavaScript SDK (`pocketbase`) | 0.29.0 | `vendor/pocketbase.umd.js` |
| Lucide icons (`lucide-static`) | 1.72.0 | `icons.svg` |
| Node.js, for the tests only | 26.13.1 | |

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
| `GITHUB_TOKEN` | GitHub token with no permissions, for [GitHub stats](#github-stats) |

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
   database, both collections and the five starting categories.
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

Sign in to the web app with the owner account, not the superuser. A sign-in lasts 5 days and is
renewed each time you open the app.

## Tests

From the project root, with Node.js installed (no packages needed):

```bash
node --test
```

## Data

- Database changes are applied from `pocketbase/pb_migrations/` when the server starts.
  Changing a collection in the admin UI writes a new migration file there.
- Edit categories in the admin UI, under **categories**. Deleting one moves its links to
  Uncategorised. Uncategorised cannot be renamed or deleted. It is the only category with
  `is_system` set: the setting cannot be changed, and a new category cannot have it.
- [Link addresses](#link-addresses) are checked and tidied by the server, so the rules apply to
  the app, the admin UI and the API alike.
- Local data lives in `pocketbase/pb_data/`, which is not committed.

## GitHub stats

Nothing is fetched automatically. **Menu**, then **Update GitHub stats**, fetches stars and the
latest release date for the repos that are due: those never fetched, or last fetched more than 48
hours ago. Under the button are the time of the last fetch and how many repos are due.

- One refresh runs at a time, and at most one every 60 seconds. Restarting the server resets that.
- GitHub is asked about 50 repos per request. A failed request is retried once, then reported, and
  changes nothing.
- A repo GitHub cannot find keeps its old numbers, is marked on its card and is listed under the
  button. It is checked again after 48 hours.
- A repo with any other error keeps its old numbers and stays due.
- A repo with tags but no published release shows "No releases".
- The server logs counts only, and the token is sent nowhere but to GitHub.

The same refresh is `POST /api/kb/refresh`, for signed-in users only. The rules are in
`pocketbase/pb_hooks/lib/github.js`.

## Link addresses

Only `https` links can be saved. An address holding a user name or password is refused.

A new or changed address is tidied before the check for duplicates:

- Spaces around it are removed, and `https` and the domain are lower-cased.
- The standard port, `:443`, is removed.
- A bare domain ends with `/`. A longer path does not.
- What follows `?` or `#` is kept. Addresses with and without `www.` are different links.

A GitHub repository (an owner and a repo name, nothing more) is saved as
`https://github.com/Owner/Repo`, without `www.`, `.git`, a final `/` or anything after `?` or `#`.
Capitals do not make it a different repository. Every other page, including a repository's issues
and folders, is a web page. The server sets each link's `kind` from its address.

The rules are in `pocketbase/pb_hooks/lib/link_url.js`.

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
