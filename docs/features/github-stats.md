# GitHub stats

## Purpose

Shows each saved repo's star count and latest release date, so you can compare repos without opening
them.

## How it behaves

**What you see**

- A repo card shows stars after the title, such as "(1,234 stars)", and "Latest release: 12 Nov 2026"
  underneath. The details panel shows both.
- A repo with no published release, even if it has tags, shows "No releases".
- A repo not fetched yet shows a dash in place of each value.
- Web pages have no stats.

**Updating**

- Nothing updates by itself, including when you add a link.
- **Menu**, then **Update GitHub stats**, fetches the repos that are due: those never fetched, or last
  fetched more than 48 hours ago.
- Under the button: "Last updated: 3 hours ago · 2 repos due". Before the first fetch it says "never".
- While it runs, the button reads "Updating…".
- If every repo updates, the only change is the new numbers and time. If none were due, it says
  "All stats are up to date."
- Messages from an update are cleared when you close the menu or the number of links changes.

**Rules**

- Only signed-in users can start an update.
- One update runs at a time, and at most one starts every 60 seconds. Restarting the server resets
  this.
- GitHub is asked about 50 repos per request.
- The app cannot set stats. A superuser can edit them in the admin UI.
- The server needs `GITHUB_TOKEN` (see the [project README](../../README.md)). The token is sent only
  to GitHub, and logs hold counts only.

## What happens when it fails

**One repo**

| Problem | Card and details panel | Under the button | Next try |
|---|---|---|---|
| GitHub can't find it | "Repo not found on GitHub" | "Not found on GitHub:" and the titles | After 48 hours |
| Any other error | "Couldn't update stats" | "Couldn't update 1 repo." | Next update |

Old numbers are kept in both cases. A renamed repo that GitHub redirects still gets its stats, and the
saved address stays as it was.

**A whole request**

A failed request is retried once after 2 seconds. If it fails again, its repos are unchanged and stay
due, and the number not updated is shown.

| Message | What happens to the remaining requests |
|---|---|
| "Couldn't reach GitHub. Try again later." | Still sent |
| "GitHub rejected the token." | Not sent |
| "GitHub's limit is reached. Try again later." | Not sent |

**The update doesn't run**

| Message | Reason |
|---|---|
| "A refresh is already running." | Another update hasn't finished |
| "Wait N seconds before refreshing again." | One started under 60 seconds ago |
| "The GitHub token isn't set up on the server." | `GITHUB_TOKEN` is empty |
| "Can't reach the server." | The app got no reply |
| "Couldn't update the stats. Try again." | Any other failure |

If a link is removed, or its address changes, during an update, its result is discarded.

## Where the code is

| File (under `pocketbase/` unless shown) | What it does |
|---|---|
| `pb_hooks/github_sync.pb.js` | The `POST /api/kb/refresh` route, limits and saving |
| `pb_hooks/lib/github.js` | Which repos are due, requests, retries and errors |
| `pb_public/js/components/refresh.js` | The button |
| `pb_public/js/utils.js` | Wording of stats and messages |
| `pb_public/js/store.js` | Puts new stats on the loaded cards |
| `pb_migrations/1795777137_init.js` | Stats fields and access rules |
| `tests/github.test.js`, `tests/utils.test.js` (project root) | Tests |

The 48-hour rule is in both `github.js` and `utils.js`. Change them together.
