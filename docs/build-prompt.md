# Claude Code prompt: AI knowledge base

Nov 27, 2026 · @Aseem

## Goal and context

You are building a personal "AI knowledge base": one web page where the owner saves links to open-source GitHub libraries and to web pages, files each under a category, and browses them filtered by category. Build it in the phases listed under Build order, and stop for review after each phase.

- **Users:** one owner. Everything sits behind sign-in.
- **Each link has:** a URL, a title, a one-line summary, an optional longer description, optional personal notes and one category. GitHub repos also show a star count and the date of the latest release.
- **Starting categories:** Orchestration, Context & Memory, Skills, Best Practices, Uncategorised. Categories are data the owner can edit, not hard-coded values.
- **Design:** a clickable mock-up already exists in light and dark. This document holds everything needed to reproduce it. If the mock-up file `Inspired.dc.html` is attached, treat it as the visual source of truth and this document as the behaviour source of truth.
- **Rule for APIs:** read the documentation for the exact PocketBase version you install before using its API, hooks or migrations. They changed between versions, so do not rely on memory.

## Stack and constraints

Use PocketBase as the only backend and Alpine.js for the page, with no frontend build step.

- **Backend:** PocketBase (one binary, SQLite). It provides the database, sign-in, REST API, admin UI and scheduled jobs. Write no separate API server. Custom logic goes in `pb_hooks`, written in JavaScript.
- **Frontend:** Alpine.js, served as static files from PocketBase's `pb_public` folder. Plain HTML, CSS and JavaScript only: no React, no bundler, no npm build, no TypeScript.
- **Libraries:** vendor them into `pb_public/vendor/` at pinned versions: Alpine.js (plus its focus plugin if used for focus trapping) and the PocketBase JavaScript SDK. The page makes no requests to outside CDNs.
- **Icons:** Lucide. Copy only the icons used into one `icons.svg` sprite and reference them with `<svg><use href="icons.svg#name">`. Icons use `currentColor`. Do not use Atlassian icons, logos or fonts.
- **Fonts:** system font stack only.
- **Hosting:** not part of this step. Run PocketBase locally as a plain binary. Docker, Caddy and the Hetzner deployment are step 2, in a separate doc, so write no Docker or Caddy files now.
- **Browsers:** current Chrome, Firefox, Safari and Edge, on desktop and mobile.

## Project structure

Use this layout, with one concern per file. Everything the browser loads lives in `pb_public`.

```
ai-knowledge-base/
├── README.md                  setup and run notes
├── .env.example               GITHUB_TOKEN (the real .env is never committed)
├── .gitignore                 pb_data, .env
└── pocketbase/
    ├── pb_migrations/         collections, fields, access rules, seed categories
    ├── pb_hooks/
    │   ├── github_sync.pb.js      daily job and the manual refresh route
    │   └── category_guard.pb.js   protects Uncategorised, moves links to Uncategorised when their category is deleted
    └── pb_public/             the web app
        ├── index.html         markup only, no logic
        ├── icons.svg          Lucide sprite
        ├── css/
        │   ├── tokens.css         colours, spacing, radius, light and dark values
        │   ├── base.css           reset and typography
        │   └── components.css     buttons, fields, cards, labels, drawers, tabs
        ├── js/
        │   ├── app.js             registers Alpine stores and components
        │   ├── api.js             every PocketBase call lives here
        │   ├── store.js           shared state: links, categories, filter, search
        │   ├── utils.js           URL checks, repo-name parsing, date formatting
        │   └── components/        login.js, addForm.js, details.js, drawer.js
        └── vendor/            alpine.min.js, focus plugin, pocketbase.umd.js
```

## Data model and access rules

Use two collections, plus PocketBase's built-in `users`. Define them in a migration file so they are version-controlled, and seed the five starting categories there.

**categories**

| Field | Type | Notes |
| --- | --- | --- |
| `name` | text, required, unique | For example Orchestration |
| `color` | select, required | One of: blue, purple, green, orange, red, teal, pink, grey |
| `sort_order` | number | Order of the tabs and the dropdown |
| `is_system` | bool | True only for Uncategorised, which cannot be renamed or deleted |

**links**

| Field | Type | Notes |
| --- | --- | --- |
| `url` | url, required, unique | Only `http` and `https`. Reject a duplicate with a clear message |
| `title` | text, required, max 120 | For GitHub repos, the repo name only, without the owner |
| `summary` | text, required, max 200 | One line, shown on the card |
| `description` | text, optional, max 5000 | Longer explanation, editable in the details panel |
| `notes` | text, optional, max 10000 | Personal notes, editable in the details panel |
| `category` | relation to categories, required | Defaults to Uncategorised |
| `kind` | select: github, web | Set on the server from the URL |
| `stars` | number, optional | Written only by the stats job |
| `latest_release_at` | date, optional | Written only by the stats job |
| `stats_status` | select: pending, ok, no\_releases, not\_found, error | Written only by the stats job |
| `stats_updated_at` | date, optional | Written only by the stats job |

**Access rules**

- Turn off public sign-up. Create the single owner account in the admin UI.
- Every list, view, create, update and delete on `links` requires a signed-in user.
- From the browser, only `description` and `notes` may change on an existing link, and `stars`, `latest_release_at`, `stats_status` and `stats_updated_at` may never be set. Enforce this with update-rule conditions, and check the exact rule syntax in the docs for your version.
- `categories` can be listed and viewed when signed in. Creating, editing and deleting them is for the admin UI only in phase one.
- Deleting a category moves its links to Uncategorised. Deleting or renaming Uncategorised is refused. Implement both in `category_guard.pb.js`.
- Turn on PocketBase's built-in rate limiting.

## Features and behaviour

After sign-in the app is one page with two slide-in drawers. Reproduce the behaviour below.

**Sign-in**

- Show a minimal sign-in screen (email and password) in the same visual style, and keep the session with PocketBase's auth store. This screen is not in the mock-up.

**Header**

- App name "Knowledge base", a search box, a Menu button and a dark-mode toggle.
- Search filters the visible links by title and URL, debounced by 200 ms.

**Category filter**

- Screens 1024px wide and up: tabs for All plus every category, ordered by `sort_order`, each with a count. The active tab is underlined in the accent colour.
- Narrower screens: replace the tabs with a labelled dropdown that lists the same options with counts, so many categories never take vertical space.

**Link cards**

- A grid with a minimum column width of 320px and a 16px gap.
- Left of the title is an icon: a branch for GitHub repos, a globe for web pages.
- The title is a button that opens the details panel, and the whole card opens it too. The ↗ icon at the top right is a real link that opens the URL in a new tab (`rel="noopener"`) and does not open the panel.
- GitHub repos show "(N stars)" after the title and a line "Latest release: \<date>" under it. Show a dash while there is no data, and "No releases" when `stats_status` is `no_releases`.
- Then the summary, then a category label coloured from the category's `color`. The label always shows the category name.
- There is no delete control on cards.

**Details panel**

- Slides in from the right, 440px wide (full width on narrow screens).
- Shows the title, category label, stars and latest release for repos, the URL, and an Open link button that opens a new tab.
- The summary is read-only. Description and notes are editable text areas with a Save button. Save stays disabled until something changes, and the status reads "Unsaved changes" or "Saved.". Closing with unsaved changes discards them without a prompt.
- "Remove link" at the bottom deletes immediately, with no confirmation, and closes the panel.
- To change the URL, title, summary or category, the owner removes the link and adds it again.

**Menu drawer**

- *Add a link:* fields URL, Title and Summary (required), Description and Notes (optional), and a Category dropdown that defaults to Uncategorised. On success, show the new card at the top at once, clear the fields, set the filter to All, keep the drawer open, and show "Added: \<title>.". A duplicate URL shows "This link is already saved."
- *GitHub stats:* a "Refresh GitHub stats" button that is disabled and reads "Updating…" while it runs, then "Last updated: \<relative time>". Show errors inline.
- *Sign out.*

**Both drawers and general behaviour**

- The drawer slides in over 250ms with a dimmed backdrop. A click on the backdrop, the close button or Esc closes it. Only one drawer is open at a time.
- Trap keyboard focus inside an open drawer, and return focus to the button that opened it.
- Respect `prefers-reduced-motion`.
- The dark-mode toggle remembers its choice in localStorage and defaults to the operating-system setting.
- Give every list a loading state, an error state and an empty state ("Nothing here yet. Open the menu to add a link.").
- Render titles, summaries, descriptions and notes as text, never as HTML.

## Visual design

The look is clean and rounded, with a blue accent, white cards on a light grey page, and colour-coded category labels. The colours below are our own, inspired by Atlassian's feel. Put them in `tokens.css` and use only variables in the other stylesheets.

```css
:root {
  --bg: #F6F7F9;  --surface: #FFFFFF;  --sunken: #EEF0F4;
  --text: #1F2A44;  --muted: #5B677D;
  --border: #D7DCE5;  --border-input: #7A8599;
  --accent: #1F5FD6;  --accent-hover: #1A4FB3;  --on-accent: #FFFFFF;
  --danger: #B42318;
  --shadow: 0 1px 3px rgba(16,24,40,.16);
  --shadow-drawer: -8px 0 24px rgba(16,24,40,.2);
  --backdrop: rgba(10,15,25,.45);
  /* category colours: background and text */
  --cat-blue-bg: #E3EDFD;    --cat-blue-fg: #174CAD;
  --cat-purple-bg: #EEE9FB;  --cat-purple-fg: #4B3A9A;
  --cat-green-bg: #DFF5E8;   --cat-green-fg: #1B6B3E;
  --cat-orange-bg: #FDEBD3;  --cat-orange-fg: #8A4B08;
  --cat-red-bg: #FDE7E4;     --cat-red-fg: #9B2C1F;
  --cat-teal-bg: #DDF3F2;    --cat-teal-fg: #0F6B66;
  --cat-pink-bg: #FBE6F1;    --cat-pink-fg: #9D2465;
  --cat-grey-bg: #E8EBF0;    --cat-grey-fg: #475569;
}
[data-theme="dark"] {
  --bg: #14181F;  --surface: #1C222B;  --sunken: #262E3A;
  --text: #E6EAF0;  --muted: #9AA5B8;
  --border: #333C4A;  --border-input: #6B7688;
  --accent: #6FA2F5;  --accent-hover: #8DB6F7;  --on-accent: #0B1A33;
  --danger: #F28B82;
  --shadow: 0 1px 3px rgba(0,0,0,.55);
  --cat-blue-bg: #1B3358;    --cat-blue-fg: #A9C8FA;
  --cat-purple-bg: #2E2753;  --cat-purple-fg: #C7BBF5;
  --cat-green-bg: #17382A;   --cat-green-fg: #8FD6AC;
  --cat-orange-bg: #44300F;  --cat-orange-fg: #F2C27E;
  --cat-red-bg: #4A1F1B;     --cat-red-fg: #F5A59B;
  --cat-teal-bg: #123B3A;    --cat-teal-fg: #8ADBD6;
  --cat-pink-bg: #4A1D35;    --cat-pink-fg: #F4AACB;
  --cat-grey-bg: #2D3542;    --cat-grey-fg: #B8C0CE;
}
```

Without a saved choice, apply the dark values when the operating system prefers dark. The red, teal and pink pairs are new: measure every pair and adjust any that falls under 4.5:1 text contrast.

**Default category colours:** Orchestration is blue, Context & Memory purple, Skills green, Best Practices orange, Uncategorised grey.

**Type and spacing**

- System font stack (`-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`), 14px body at 1.5 line height. Page title 24px/600, card and panel titles 16–20px/600, small text 13px.
- Spacing scale 4, 8, 12, 16, 24, 32, 48px. Page content is at most 1120px wide with 32px 24px padding.
- Corner radius: 6px for buttons and fields, 8px for cards, 3px for category labels.

**Components**

- *Button:* at least 44px tall, 6px radius, 1px `--border-input` border, `--surface` fill. The primary button uses the accent fill with `--on-accent` text. Icon-only buttons have an `aria-label` and a 44px hit area.
- *Field:* at least 44px tall, 6px radius, 1px `--border-input` border. Labels sit above in 13px/600 `--muted`.
- *Card:* `--surface` fill, 1px `--border`, 8px radius, 16px padding. On hover it gains `--shadow` and a `--border-input` border.
- *Category label:* 11px, 700, uppercase, 0.04em letter spacing, 1px 6px padding, 3px radius, colours from the category's `color`.
- *Tabs:* 44px tall, 600 weight. The active tab shows a 2px accent underline and accent text, and the rest use `--muted`.
- *Drawer:* 440px wide (max 100%), `--surface` fill, `--shadow-drawer`, 24px padding, over a `--backdrop` overlay.
- *Focus:* a 2px accent outline with a 2px offset on every interactive element.

**Quality bar:** text contrast of at least 4.5:1, input borders and focus rings at least 3:1, touch targets at least 44px, and meaning is never conveyed by colour alone.

## GitHub stats job

The server fetches stars and the latest release for every GitHub link in a few batched requests, once a day and on demand. The token never reaches the browser.

- **Token:** read `GITHUB_TOKEN` from the environment. It is a token with no permissions, since only public data is needed, but GitHub's GraphQL API requires one. Never log it or send it to the client.
- **Batching:** query up to 50 repos per request, using aliases, and ask for `stargazerCount`, `latestRelease { publishedAt }` and `isArchived`. 500 repos then take about 10 requests per run. Parse `owner/name` from the URL. A GitHub URL that is not a repo (an organisation page, an issue) is saved as `kind = web`.
- **Result per link:**
  - Repo with a release: set `stars`, `latest_release_at`, `stats_status = ok`.
  - Repo with no release: set `stars`, clear `latest_release_at`, `stats_status = no_releases`.
  - Repo not found: keep the old numbers, set `stats_status = not_found` and list it in the refresh result so the owner can check whether it was renamed or deleted.
  - Always set `stats_updated_at`.
- **Failed request** (network error, bad token, rate limit): change nothing, retry once after a short pause, then report the error. The next scheduled run tries again.
- **Schedule:** a daily job registered with `cronAdd` at a fixed quiet hour, for example 03:30 server time.
- **On demand:** a signed-in-only route `POST /api/kb/refresh` runs the same function and returns counts (`updated`, `no_releases`, `not_found`, `errors`). The Menu button calls it. Prevent two runs at once, and allow at most one manual refresh per 60 seconds.
- **New links:** when a GitHub link is created, sync that one link in the background so its stars appear within seconds.
- **Last updated:** the page shows the newest `stats_updated_at` among the loaded links.
- **Logging:** log run counts only, never tokens or full responses.

## Engineering practices and security

Keep the code small and readable, and treat every saved link as untrusted text.

**Alpine.js**

- Register components with `Alpine.data()` and shared state with `Alpine.store()` in the JS files. The HTML holds only short bindings, never long inline `x-data` objects.
- Use one store for shared state (links, categories, filter, search, which drawer is open, theme) and local component state for forms.
- Derived values such as the filtered list and the tab counts are getters.
- `x-for` always has a `:key` (the record id). Use `x-show` for drawers so the slide animation works, and `x-cloak` to avoid a flash before Alpine starts.
- Use `x-text`, never `x-html`.
- All PocketBase calls go through `api.js`. Handle errors in one place and show a plain message.
- Write the JS as ES modules (`<script type="module">`) so `utils.js` can also be tested in Node.

**Security**

- Accept only `http` and `https` URLs. Validate in the browser and again on the server, normalise before checking for duplicates, and never build an `href` from unvalidated input. External links use `rel="noopener noreferrer"`.
- Write access rules as in Data model, and test them with a signed-out request.
- Keep the GitHub token in `.env`, out of git. Locally the PocketBase admin UI at `/_/` is reachable only on localhost. Locking it down on the server is part of step 2.
- Caddy will send the security headers in step 2 (a same-origin Content-Security-Policy, `X-Content-Type-Options: nosniff`, a strict `Referrer-Policy`, `frame-ancestors 'none'` and HSTS). Build the app so it works under them: no inline scripts or styles and no requests to outside hosts.
- Alpine's standard build needs `unsafe-eval` in the CSP. Use Alpine's CSP-compatible build, which works with logic kept in `Alpine.data()`. If something forces `unsafe-eval`, say so in the README and note the trade-off.
- Use a strong owner password, keep sign-up off, and keep rate limiting on.

**Accessibility**

- Use real buttons, links, inputs and labels. The only click handler on a non-interactive element is the whole-card click, and the title stays a real button.
- Drawers are `role="dialog"` with an `aria-label`, are `aria-hidden` while closed, trap focus, close on Esc and return focus. Status messages use `role="status"`.
- Icon-only buttons have an `aria-label`. Category labels always show text.
- Everything works with the keyboard alone and has a visible focus ring. Check it with the keyboard and one screen reader before calling a phase done.

**Code quality**

- One concern per file, no dead code, and comments only where the reason is not obvious.
- Pin and record the versions of PocketBase, Alpine, the PocketBase SDK and the Lucide icons used.
- Test the pure functions (URL checks, repo-name parsing, mapping a GitHub response to fields) with Node's built-in test runner and no dependencies.
- Write a README covering setup, environment variables, running locally and the pinned PocketBase version. Backup, restore and upgrades are added in step 2.
- Use small commits, at least one per phase.

## Running locally

Step 1 runs entirely on the owner's machine with the PocketBase binary. Do not write a Dockerfile, a Compose file, a Caddyfile or any server setup now. Those are step 2, in a separate doc.

- **Accounts:** set up the database by running PocketBase, which builds `pb_data` and applies the migrations on first start. For testing, create throwaway dev-only accounts (a superuser and an owner user, for example `dev@localhost.test`) with generated passwords, and keep them in a gitignored file, never in chat or git. Never ask the owner for a real email or password, and do not create real accounts: the owner does that themselves in step 2.
- **First run:** document, for the owner to follow, how to create their own admin account and single owner user, using the command-line or admin-UI steps for the pinned version.
- **Local development:** document running the PocketBase binary from the `pocketbase/` folder with `GITHUB_TOKEN` set in the environment, and where to open the app and the admin UI on localhost.
- **Pin the PocketBase version** in the README, so step 2 can use the same one.

## Build order

Build in six phases, plus an optional seventh, and stop after each one. At each stop, run the checks, summarise what changed and list any place you departed from this document, then wait for approval.

1. **Backend foundation.** Repo and PocketBase running locally as a plain binary, with the migration that creates both collections, the access rules and the five seeded categories, plus empty hook files.
   - Done when `pocketbase serve` starts PocketBase locally, the admin UI shows both collections with five categories, and a signed-out request to `links` is refused.
2. **Design foundation.** `tokens.css`, `base.css`, `components.css`, the icon sprite, the vendored libraries, and an `index.html` shell with the header, tabs, a card and both drawers using static sample data.
   - Done when it matches the mock-up in light and dark at 1280px and 390px wide.
3. **Read-only app.** Sign-in, loading categories and links, tabs and the small-screen dropdown, search, cards, and the read-only details panel.
   - Done when a signed-in owner sees a seeded link, filters and counts are correct, the tabs become a dropdown under 1024px, the panel opens and Esc closes it, and a signed-out visitor sees only the sign-in screen.
4. **Write actions.** The add form with validation and the duplicate message, saving description and notes, and removing a link, with errors shown and the screen rolled back on failure.
   - Done when add, edit and remove survive a reload, a `javascript:` URL is rejected in the browser and on the server, and a direct API call cannot change the URL, title, summary, category or stats of an existing link.
5. **GitHub stats.** The daily job, the manual refresh route, the single-link sync on create, and all the UI states.
   - Done when a few real repos get stars and release dates, a repo with no releases shows "No releases", a missing repo is marked `not_found` and keeps its old numbers, a second refresh within 60 seconds is refused with a message, and the token appears in no browser traffic.
6. **Hardening and polish.** A check that the app works under a strict same-origin CSP, the accessibility pass, loading, error and empty states, the finished README, recorded versions and passing unit tests.
   - Done when an automated accessibility check reports no serious issues, the keyboard-only and screen-reader pass is clean, and the browser console shows no CSP violations.
7. **Import (optional).** A one-off script that loads an existing list (CSV or JSON) into `links`, then runs a stats refresh. Do this only if the owner supplies the list.

## Assumptions to confirm and out of scope

These are choices I made while writing this prompt. Change any of them before it goes to Claude Code.

**Assumptions**

- The card shows a one-line summary, and description and notes are optional and editable in the details panel. In the earlier mock-ups the summary was called the description.
- One owner signs in with email and password, and sign-up is off. The sign-in screen is new and not in the mock-up.
- Duplicate URLs are refused. This was not in the original request.
- Categories are edited in the PocketBase admin UI in phase one, not inside the app.
- A GitHub repo's title is the repo name only, so two repos with the same name from different owners look alike. The link still goes to the right one.
- Stats refresh runs on the server. The mock-up's GitHub token box and its "Updating 3 / 5" progress count are dropped: the real button shows "Updating…".
- Search covers title and URL only.
- Deployment on Hetzner is step 2, in a separate doc. The server's CPU type and the domain name are needed only then.

**Out of scope**

- In-app category management, tags, import and export screens, several users, sharing, a browser extension or bookmarklet.
- Fetching the title and summary from the page automatically. The owner uses the separate `kb-link-summary` skill for that.
- Editing the URL, title, summary or category in place, undo for removals, and offline use.

**Before sending this to Claude Code**

- Put the mock-up `Inspired.dc.html` in the project folder, for example as `design/inspired.html`, and mention it in your first message.
- Create a GitHub token with no permissions for the stats job and keep it out of the chat.
