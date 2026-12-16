# Tags

## Purpose

Groups related links and notes inside a category, such as `evals` inside Best Practices.

## How it behaves

Tags exist on the server only so far. The app doesn't show them or let you make them yet.

- A tag has a name and belongs to one category. Its category can't be changed, and its name can.
- A name is 1 to 80 characters. Spaces around it are removed. No two tags can share a name, ignoring
  capitals, even in different categories.
- A link or a note can have up to 20 tags, or none.
- Its tags must be in the same category as the link or note. To move a tagged link or note to
  another category, clear its tags in the same save.
- Deleting a tag leaves its links and notes in place, with their other tags.
- Deleting a category moves its tags to [Uncategorised](categories.md), along with its links and
  notes. They keep their tags.

## What happens when it fails

The server refuses these changes, even from a superuser.

| Change | Message |
|---|---|
| Giving a link or note a tag from another category, or moving it away from its tag's category | "Choose tags from the same category." |
| Changing a tag's category | "A tag's category cannot be changed." |

## Where the code is

| File (under `pocketbase/`) | What it does |
|---|---|
| `pb_migrations/1797427371_add_tags_and_notes.js` | The collection, the tags field on links and notes, and access rules |
| `pb_hooks/tag_rules.pb.js` | Trims the name and keeps the category fixed |
| `pb_hooks/lib/tag_match.js` | Checks that a tag is in its link's or note's category |
| `pb_hooks/link_rules.pb.js`, `pb_hooks/note_rules.pb.js` | Apply that check |
| `pb_hooks/category_guard.pb.js` | Moves tags when their category is deleted |
| `e2e/api/tags.spec.js` (project root) | API tests, for the [test cases](../tests/tags.tests.md) |
