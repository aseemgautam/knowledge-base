# Code map

What each file does. For what the app does, see the [feature files](features/README.md).

Update this file when you add, remove or rename a file, or change its job.

## Server: `pocketbase/`

| File | Job |
|---|---|
| `pb_migrations/1795777137_init.js` | Creates the collections, access rules and starting categories, turns sign-up off and rate limiting on |
| `pb_migrations/1797251132_allow_category_change.js` | Lets a saved link's category change |
| `pb_migrations/1797427371_add_tags_and_notes.js` | Creates tags and notes, and adds optional tags to links |
| `pb_hooks/link_rules.pb.js` | Applies the rules when a link is saved: trims text, tidies the address, refuses duplicate repos, sets defaults and checks the tags |
| `pb_hooks/note_rules.pb.js` | Applies the rules when a note is saved: trims text, tidies the source, sets defaults and checks the tags |
| `pb_hooks/tag_rules.pb.js` | Trims a tag's name and keeps its category fixed |
| `pb_hooks/category_guard.pb.js` | Protects Uncategorised, and moves links, notes and tags there when their category is deleted |
| `pb_hooks/github_sync.pb.js` | Runs a GitHub stats update when the app asks for one |
| `pb_hooks/lib/link_url.js` | Reads and tidies a link address, and tells GitHub repos from web pages |
| `pb_hooks/lib/github.js` | Decides which repos are due, asks GitHub and reads the replies |
| `pb_hooks/lib/tag_match.js` | Refuses a tag from another category than its link or note |

## Web app: `pocketbase/pb_public/`

| File | Job |
|---|---|
| `index.html` | The page's markup: sign-in screen, header, the link and note cards and the panels |
| `js/app.js` | Starting point: registers the shared state and components with Alpine |
| `js/store.js` | Holds what the page's parts share, such as links, categories, the view, search, the open panel and the theme, and the actions that change them |
| `js/noteStore.js` | Holds the notes, and the actions that save and remove them |
| `js/tagStore.js` | Holds the tags and the tag being filtered by, and the actions that change them |
| `js/api.js` | Talks to PocketBase |
| `js/utils.js` | Functions that only turn input into a result: address checks, search, dates and messages, including the sign-in messages |
| `js/theme-init.js` | Applies light or dark mode before the page appears |
| `js/version.js` | The app's version number, shown on the sign-in screen and in the menu |
| `js/components/login.js` | The sign-in form |
| `js/components/addForm.js` | The form for adding a link |
| `js/components/details.js` | Editing and removing a link in its panel |
| `js/components/noteDetails.js` | The note panel: adding, editing and removing a note |
| `js/components/tagManager.js` | The **Manage tags** panel: adding, renaming and deleting a category's tags |
| `js/components/drawer.js` | Opening and closing a panel |
| `js/components/refresh.js` | The **Update GitHub stats** button |
| `css/tokens.css` | Colours for light and dark, fonts, sizes and spacing |
| `css/base.css` | Defaults for plain page elements, focus outlines and reduced motion |
| `css/components.css` | Styles for the parts of the page, such as buttons, fields, cards and panels |
| `icons.svg` | The icons the page uses |
| `favicon.svg` | The browser tab icon |

### Libraries: `vendor/`

Unchanged copies, at the versions in the [project README](../README.md). Don't edit them.

| File | Library |
|---|---|
| `vendor/alpine.min.js` | Alpine.js, which connects the page to the code (CSP build) |
| `vendor/alpine-focus.min.js` | Alpine plugin that keeps keyboard focus inside an open panel |
| `vendor/pocketbase.umd.js` | PocketBase JavaScript SDK |

## Tests: `tests/`

| File | Tests |
|---|---|
| `utils.test.js` | `js/utils.js`, and that its due rule matches the server's |
| `link_url.test.js` | `pb_hooks/lib/link_url.js` |
| `github.test.js` | `pb_hooks/lib/github.js` |
| `changed_cases.test.js` | `scripts/changed-cases.mjs` |

## Scripts: `scripts/`

| File | Job |
|---|---|
| `changed-cases.mjs` | Says whether a test case or its documented row changed since `main`, from the changed lines in `git diff`. The test-case command uses it to skip the verifier agent when nothing changed |

## Playwright tests: `e2e/`

Run with `npm run e2e`, or `npm run e2e:ui` and `npm run e2e:api` for one kind. They start their own
PocketBase on port 8191 with a temporary data folder.

| File | Job |
|---|---|
| `global.setup.js` | Starts the throwaway PocketBase without the GitHub token, creates its test accounts and a superuser token for the API tests, and removes it all afterwards |
| `auth.setup.js` | Signs in once and saves the session for the other tests |
| `ui/helpers.js` | What the browser tests share: finding the panels, cards and tabs, and filling and sending the form |
| `ui/adding-links.spec.js` | Browser tests for [adding links](tests/adding-links.tests.md), by test case number |
| `ui/link-details.spec.js` | Browser tests for [link details](tests/link-details.tests.md), by test case number |
| `ui/categories.spec.js` | Browser tests for [categories](tests/categories.tests.md), by test case number |
| `ui/sign-in.spec.js` | Browser tests for [sign-in](tests/sign-in.tests.md), by test case number |
| `ui/browsing.spec.js` | Browser tests for [browsing](tests/browsing.tests.md), by test case number |
| `ui/tags.spec.js` | Browser tests for [tags](tests/tags.tests.md), by test case number |
| `ui/notes.spec.js` | Browser tests for [notes](tests/notes.tests.md), by test case number |
| `api/helpers.js` | What the API tests share: the owner, a superuser and a signed-out caller, and removing what a test made |
| `api/adding-links.spec.js` | API tests for [adding links](tests/adding-links.tests.md), by test case number |
| `api/link-details.spec.js` | API tests for [link details](tests/link-details.tests.md), by test case number |
| `api/categories.spec.js` | API tests for [categories](tests/categories.tests.md), by test case number |
| `api/sign-in.spec.js` | API tests for [sign-in](tests/sign-in.tests.md), by test case number |
| `api/tags.spec.js` | API tests for [tags](tests/tags.tests.md), by test case number |
| `api/notes.spec.js` | API tests for [notes](tests/notes.tests.md), by test case number |

## Test cases: `docs/tests/`

| File | Job |
|---|---|
| `adding-links.tests.md` | Test cases for [adding links](features/adding-links.md), each with its level: Browser or API |
| `link-details.tests.md` | Test cases for [link details](features/link-details.md) |
| `categories.tests.md` | Test cases for [categories](features/categories.md) |
| `sign-in.tests.md` | Test cases for [sign-in](features/sign-in.md) |
| `browsing.tests.md` | Test cases for the header in [browsing](features/browsing.md) |
| `tags.tests.md` | Test cases for [tags](features/tags.md) |
| `notes.tests.md` | Test cases for [notes](features/notes.md) |

## Project root

| File | Job |
|---|---|
| `README.md` | Setting up and running the project |
| `AGENTS.md` | How coding agents should work on the project |
| `package.json`, `package-lock.json` | The Playwright version, for the Playwright tests only |
| `playwright.config.js` | Settings for the Playwright tests: a setup project, a `ui` project and an `api` project |
| `.claude/agents/playwright-verifier.md` | A Claude Code agent that reviews one Playwright test against its test case, and explains a failure |
| `.claude/commands/run-and-verify-test-case.md` | The `/run-and-verify-test-case` command: runs one case, calls the agent when the test failed or changed, and saves a verdict in `e2e-reports/` |
| `.env.example` | Template for `.env`, which holds the GitHub token |
| `.gitignore` | Keeps local data, secrets and the PocketBase program out of Git |
| `.github/workflows/deploy.yml` | On a push to `main`, runs the tests and then deploys |
