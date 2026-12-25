# Browsing

## Purpose

Helps you find a saved link by its category, tag, title or address. The same page shows
[notes](notes.md) when you switch the view.

## How it behaves

**Header**

- The app's name, the **Menu** button and the dark mode button stay on one row at every width. If
  space runs out, the name is cut short with "…".
- On screens narrower than 600px, the **Menu** button shows only its icon.

**Links and notes**

- **Links | Notes**, at the top right, switches the page's heading, cards, tabs, tags and search to
  [notes](notes.md). It starts on Links after every reload.

**Categories**

- Tabs show **All** and each category, with the number of links in each. Searching does not change
  the numbers.
- On screens narrower than 1024px, a **Category** dropdown replaces the tabs.
- Their order is set in [Categories](categories.md).

**Tags**

- A chosen category shows its [tags](tags.md) above the search box, to filter by.

**Search**

- Filters the chosen category by title and address, ignoring capitals. The leading `https://` is not
  searched, and nor are the summary, description or notes.
- The box says where it is searching, such as "Search in Skills".
- Results change shortly after you stop typing.

**Cards**

- The newest link comes first.
- A card shows an icon (a branch for a GitHub repo, a globe for a web page), the title, the summary
  and the category in its colour, followed by the link's tags. Repos also show [GitHub stats](github-stats.md).
- The arrow icon opens the link in a new tab. Clicking elsewhere on the card opens
  [Link details](link-details.md).

**Panels**

- The menu, link details, a note and **Manage tags** slide in from the right, one at a time.
- The menu shows the app's version on the same line as **Sign out**.
- To close a panel, use its close button, press Esc or click the dimmed page.
- If your system asks for reduced motion, panels don't slide.

**Dark mode**

- The button in the header switches between light and dark.
- The app follows your system setting until you choose. Your choice is remembered in that browser.

**Reloading**

The chosen category, tag and search start afresh when you reload. Changes made elsewhere, such as in
the admin UI or on another device, appear after a reload.

## What happens when it fails

| Message | When |
|---|---|
| "Loading links…" | The links are on their way |
| "Couldn't load your links." with **Try again** | Loading failed |
| "No links match your search." | The category or tag has links, but none match |
| "No links have this tag yet." | The chosen tag is on no links |
| "Nothing here yet. Open the menu to add a link." | The category is empty |

Tabs, search and cards appear only after loading succeeds.

## Where the code is

| File (under `pocketbase/` unless shown) | What it does |
|---|---|
| `pb_public/index.html` | Header, tabs, dropdown, search, cards and panels |
| `pb_public/js/store.js` | Chosen category, search, messages, panels and theme |
| `pb_public/js/utils.js` | The search rule |
| `pb_public/js/components/drawer.js` | Opening and closing panels |
| `pb_public/js/theme-init.js` | Applies the theme before the page appears |
| `pb_public/js/version.js` | The version number |
| `pb_public/css/` | Layout, the 600px and 1024px switches, and light and dark colours |
| `tests/utils.test.js`, `e2e/ui/browsing.spec.js` (project root) | Tests |
