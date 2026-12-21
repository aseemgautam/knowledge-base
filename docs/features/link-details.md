# Link details

## Purpose

Shows everything saved about a link, and lets you move it, keep notes on it or remove it.

## How it behaves

**Viewing**

- Click a card to open its panel. It is 440px wide, or the full width on narrow screens.
- It shows the title, category, [tags](tags.md), address, an **Open link** button for a new tab, the summary, the
  description and your notes. Repos also show [GitHub stats](github-stats.md).

**Editing**

- Only the category, tags, description and notes can be edited. Picking another category unticks the
  tags.
- **Save** works once something has changed. Beside it is "Unsaved changes" or "Saved."
- The category label and the tab counts change once the server confirms.
- Saving notes without picking a category or tags keeps a move or a retag made on another device.
- If the link is moved out of the tab you are on, its card goes. Closing the panel then puts focus
  on the card now in its place, or on **Menu** if there is none.
- Closing the panel discards unsaved changes without asking. A save already sent still goes through.

**Removing**

- **Remove link** deletes the link at once. There is no confirmation and no undo.
- The panel closes and the card goes once the server confirms.

To change a URL, title or summary, remove the link and add it again, copying across any description
and notes first. A superuser can change them in the admin UI instead.

## What happens when it fails

| Message | Shown | What it means |
|---|---|---|
| "Can't reach the server." | Beside the button used | Nothing changed |
| "Couldn't save. Try again." | Beside **Save** | Your edits stay in the panel |
| "Couldn't remove the link. Try again." | Under **Remove link** | The link is still there |
| "This link is in another category now. Reload the page to choose its tags." | Beside **Save** | It was moved elsewhere while you were choosing its tags |
| "This link no longer exists." | Above the cards | It was removed elsewhere. The panel closes and the card goes |
| "Couldn't save" or "Couldn't remove", with the title | Above the cards | The failure arrived after you closed the panel |

A message above the cards clears when you open a panel.

## Where the code is

| File (under `pocketbase/`) | What it does |
|---|---|
| `pb_public/js/components/details.js` | Editing, saving, removing and messages |
| `pb_public/js/store.js` | Updates or drops the card |
| `pb_public/js/api.js` | Calls to the server |
| `pb_public/index.html` | The panel |
| `pb_migrations/1795777137_init.js`, `pb_migrations/1797251132_allow_category_change.js` | Which fields can change |
| `e2e/ui/link-details.spec.js`, `e2e/api/link-details.spec.js` (project root) | Browser and API tests, for the [test cases](../tests/link-details.tests.md) |
