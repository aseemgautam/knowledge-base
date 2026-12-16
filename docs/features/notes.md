# Notes

## Purpose

Saves text worth keeping, such as a useful Reddit comment, under a title.

## How it behaves

Notes exist on the server only so far. The app doesn't show them or let you write them yet.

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
valid `https://` address, or a tag from another category.

## Where the code is

| File (under `pocketbase/`) | What it does |
|---|---|
| `pb_migrations/1797427371_add_tags_and_notes.js` | The collection and access rules |
| `pb_hooks/note_rules.pb.js` | Trims text, tidies the source, sets the default category and checks the tags |
| `pb_hooks/category_guard.pb.js` | Moves notes when their category is deleted |
| `e2e/api/notes.spec.js` (project root) | API tests, for the [test cases](../tests/notes.tests.md) |
