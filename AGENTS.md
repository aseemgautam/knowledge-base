# Knowledge base: notes for coding agents

A personal web page where its owner saves links to GitHub repos and web pages.
PocketBase is the only backend. The page uses Alpine.js with plain HTML, CSS and
JavaScript.

## Read first

- `docs/features/README.md`: what the app does. Read the file for the feature
  you're changing. Each one shows where its code is.
- `docs/code-map.md`: what each file does.
- `README.md`: versions, setup, running, tests and the security policy.

Update the feature file in the same change as any change in behaviour, and the
code map when you add, remove or rename a file or change its job. If the code
and the docs disagree, ask the owner which is right.

## Version

`pocketbase/pb_public/js/version.js` holds the app's version. Raise it in the same
change as any change in behaviour: the last number for a fix, such as 1.0.0 to
1.0.1, and the middle one for a feature, such as 1.0.1 to 1.1.0. Ask the owner
before raising the first.

## Testing a change

- Run `node --test`, and `npm run e2e` for the Playwright tests (UI in `e2e/ui/`, API in
  `e2e/api/`). They start their own server on port 8191 with a temporary data folder.
- Name each Playwright test after its case in `docs/tests/`, with its ID and Title, such as
  `AL-30: Empty form asks for an address`. Write the title out, not built from a variable.
- Test from outside, not from the code. Anything a person sees or does (messages, focus, field
  states) is a UI test. A rule a client can reach (tidying addresses, duplicates, limits, access)
  is an API test. Unit tests in `tests/` are for the developer and aren't listed in `docs/tests/`.
- To try the app, use another port and a temporary data folder (`--http`,
  `--dir`), leaving the owner's server and data alone.

## Code rules

- No build step, npm packages or requests to outside sites from the page. The only npm package is
  Playwright, for the UI and API tests.
- Ask before adding a library or changing a pinned version. Never run
  `./pocketbase update`.
- Read the docs for the pinned PocketBase version before using its API.
- All PocketBase calls from the page go in `js/api.js`.
- Put logic in Alpine components and the store, with short bindings in the HTML.
- Show saved text with `x-text`, never `x-html`.
- No inline scripts or styles. The app must work under the README's security
  policy.
- Define colours in `css/tokens.css` and use those variables elsewhere.
- Enforce data rules on the server, not only in the page.
- One concern per file, no dead code, comments only to explain a non-obvious
  reason.
- Test pure functions.

## PocketBase

- Hook handlers run in isolation. Load helpers inside the handler:
  `` require(`${__hooks}/lib/github.js`) ``
- Hook code has no `URL` global.
- Only `*.pb.js` files directly in `pb_hooks/` load by themselves.
- A running server restarts when a hook file changes.
- Change the database with a new migration. Don't edit one that has been
  deployed.

## Secrets

- Never display, log or commit `.env`, `pocketbase/.dev-credentials` or the
  GitHub token. The token is sent only to GitHub.
- Test with throwaway accounts such as `dev@localhost.test`, with generated
  passwords kept in `pocketbase/.dev-credentials`.
- Never ask the owner for a real email, password or token.

## Deployment

Every push to `main` runs the unit and Playwright tests and then deploys over SSH
(`.github/workflows/deploy.yml`). Never push unless the owner asks.

## Working with the owner

- Ask when something is unclear. Don't assume.
- For larger changes, give a short plan and wait for approval.
- Explain in plain words, with examples.
- Commit only when asked, in small commits.
- Small visual differences are fine. Don't add workarounds to match pixels.
