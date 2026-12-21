# Notes

## Purpose

Saves text worth keeping, such as a useful Reddit comment, under a title.

## How it behaves

**The Notes view**

- **Links | Notes**, at the top right of the page, switches what the page shows. The heading, the
  category tabs with their numbers, the [tag](tags.md) row and the search follow the view.
- The category, the chosen tag and the search stay when you switch.
- A note's card shows its title, the first four lines of its text, its category and its tags. The
  newest note comes first. Where a note has a source, an arrow opens it in a new tab. Clicking
  elsewhere on the card opens the note.
- Search looks in the title and the text, ignoring capitals. Results change shortly after you stop typing.
- **New note**, beside the search box, opens an empty note.

**The note panel**

- It is wider than the link panel: 640px, or the full width on narrow screens.
- It has a title, a category, [tags](tags.md) for that category, the text and a source address.
  A new note starts in the category you are browsing, or Uncategorised on **All**.
- Choosing another category unticks the tags. Going back to the note's own category brings them back.
- **Save** works once something has changed. Beside it is "Unsaved changes" or "Saved." Saving a new
  note keeps the panel open on it, shows **All** and clears the search so the card is in view.
- Saving only sends what you changed, so a change made on another device to another field is kept.
- **Remove note** deletes the note at once, with no confirmation and no undo. It shows only for a saved note.
- Closing the panel, with the close button or by tapping outside it, discards unsaved changes to a saved
  note without asking. A new note that was typed into but not saved is kept: **New note** brings it back
  as it was, even after opening a saved note in between. It is gone once saved, or on signing out.

**The fields**

| Field | Rules |
|---|---|
| Title | Required. Up to 120 characters |
| Text | Required. Plain text, up to 10,000 characters. Paragraphs are kept |
| Source | Optional. The address the text came from, with the same rules as a [link's address](adding-links.md). Several notes can share one |
| Category | Starts at Uncategorised |
| Tags | Optional. Up to 20 [tags](tags.md), from the note's category |

Spaces around the title, text and source are removed. Deleting a category moves its notes to
Uncategorised.

## What happens when it fails

The server refuses a note with a blank title or text, a field over its limit, a source that isn't a
valid `https://` address, or tags from another category. The page says so first where it can.

| Message | Shown | Reason |
|---|---|---|
| "Enter a title." | Under Title | Empty |
| "Enter some text." | Under Text | Empty |
| "Enter a full address starting with https://." | Under Source | Not `https` |
| "That address isn't valid." | Under Source | It can't be read as an address |
| "Remove the user name and password from the address." | Under Source | It holds sign-in details |
| "Can't reach the server." | Beside **Save** or under **Remove note** | The app got no reply |
| "Couldn't save. Try again." | Beside **Save** | Any other failure. Your edits stay in the panel |
| "Couldn't remove the note. Try again." | Under **Remove note** | The note is still there |
| "This note is in another category now. Reload the page to choose its tags." | Beside **Save** | It was moved elsewhere while you were choosing its tags |
| "This note no longer exists." | Above the cards | It was removed elsewhere. The panel closes and the card goes |
| "Couldn't save" or "Couldn't remove", with the title | Above the cards | The failure arrived after you closed the panel |
| "No notes match your search.", "No notes have this tag yet." or "Nothing here yet. Choose New note to write one." | Instead of the cards | Nothing to show |

## Where the code is

| File (under `pocketbase/` unless shown) | What it does |
|---|---|
| `pb_public/index.html` | The switch, the note cards and the note panel |
| `pb_public/js/noteStore.js` | The loaded notes, and saving, removing and dropping them |
| `pb_public/js/components/noteDetails.js` | The note panel: the fields, saving, removing and messages |
| `pb_public/js/store.js` | The chosen view, what each view shows, and opening the panel |
| `pb_public/js/utils.js` | Search, the checks in the browser and the messages shown |
| `pb_public/js/api.js` | Calls to the server |
| `pb_migrations/1797427371_add_tags_and_notes.js` | The collection and access rules |
| `pb_hooks/note_rules.pb.js` | Trims text, tidies the source, sets the default category and checks the tags |
| `pb_hooks/category_guard.pb.js` | Moves notes when their category is deleted |
| `tests/utils.test.js` (project root) | Unit tests |
| `e2e/ui/notes.spec.js`, `e2e/api/notes.spec.js` (project root) | Browser and API tests, for the [test cases](../tests/notes.tests.md) |

Some rules and messages are in both the browser and the server (`utils.js` and `note_rules.pb.js`),
and so are the length limits (`index.html` and the migration). Change each pair together.
