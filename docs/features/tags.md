# Tags

## Purpose

Groups related links and notes inside a category, such as `evals` inside Best Practices.

## How it behaves

**Managing**

- Choose a category, then the tag button beside the search box (**Manage tags**). The panel lists
  that category's tags, each with how many links and notes have it, such as "1 link · 2 notes".
- Type a name under **New tag** and choose **Add**. **Rename** edits a name in place.
- **Delete** asks first, saying how many links and notes it comes off. They stay, with their other
  tags, and nothing else is deleted.
- A name is 1 to 80 characters. Spaces around it are removed. No two tags can share a name, ignoring
  capitals, even in different categories.
- A tag's category can't be changed.

**Tagging a link**

- The [add form](adding-links.md) and [link details](link-details.md) list the tags of the chosen
  category. Tick as many as you like, up to 20, or none.
- Choosing another category unticks them, because a link's tags must be from its own category.
- A card shows its link's tags beside the category.

**Filtering**

- In a category that has tags, they show above the search box, each with its number of links, or of
  [notes](notes.md) under **Notes**. Choose one to see only the links or notes that have it, and
  choose it again to see them all. It stays chosen when you switch between **Links** and **Notes**.
- The search looks within the chosen tag.
- Changing the category clears the tag. There is no tag row or tag button on **All**.

**Notes**

A note takes tags under the same rules. Its panel has the same tick boxes, and its card shows its
tags.

**Deleting a category**

Its tags move to [Uncategorised](categories.md), along with its links and notes, which keep their
tags.

## What happens when it fails

| Message | Shown | Reason |
|---|---|---|
| "Enter a name for the tag." | In **Manage tags** | The name is blank |
| "There is already a tag with that name. Names are shared by all categories." | In **Manage tags** | Another tag has it, in any category |
| "Couldn't add the tag.", "Couldn't rename the tag." or "Couldn't delete the tag.", with "Try again." | In **Manage tags** | Any other failure |
| "Can't reach the server." | In **Manage tags** | The app got no reply |
| "No links have this tag yet." | Instead of the cards | The chosen tag is on no links |
| "This link is in another category now. Reload the page to choose its tags." | Beside **Save** | The link was moved elsewhere while you were choosing its tags |

Whatever the client, even a superuser, the server refuses a tag from another category than its link
or note ("Choose tags from the same category.") and a change to a tag's category ("A tag's category
cannot be changed.").

## Where the code is

| File (under `pocketbase/`) | What it does |
|---|---|
| `pb_public/js/tagStore.js` | The loaded tags, the chosen tag and the calls that change them |
| `pb_public/js/components/tagManager.js` | The **Manage tags** panel |
| `pb_public/index.html` | The tag row, the tick boxes and the panel |
| `pb_migrations/1797427371_add_tags_and_notes.js` | The collection, the tags field on links and notes, and access rules |
| `pb_hooks/tag_rules.pb.js` | Trims the name and keeps the category fixed |
| `pb_hooks/lib/tag_match.js` | Checks that a tag is in its link's or note's category |
| `pb_hooks/link_rules.pb.js`, `pb_hooks/note_rules.pb.js` | Apply that check |
| `pb_hooks/category_guard.pb.js` | Moves tags when their category is deleted |
| `e2e/ui/tags.spec.js`, `e2e/api/tags.spec.js` (project root) | Browser and API tests, for the [test cases](../tests/tags.tests.md) |
