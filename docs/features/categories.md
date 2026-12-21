# Categories

## Purpose

Groups links so you can browse one subject at a time.

## How it behaves

**Starting categories**

| Name | Colour |
|---|---|
| Orchestration | Blue |
| Context & Memory | Purple |
| Skills | Green |
| Best Practices | Orange |
| Uncategorised | Grey |

Each link has exactly one category. To move a link, pick another in its
[panel](link-details.md).

**Changing them**

A superuser changes categories in the admin UI, under **categories**. Reload the app to see the
changes.

| Field | Meaning |
|---|---|
| `name` | Required. No two categories can have the same name |
| `color` | Blue, purple, green, orange, red, teal, pink or grey |
| `sort_order` | Order of the tabs and dropdowns. Equal numbers are ordered by name |
| `is_system` | Marks Uncategorised |

**Uncategorised**

- A new link goes here unless you choose another category.
- Deleting another category moves its links, [notes](notes.md) and [tags](tags.md) here.
- It can't be renamed or deleted. Its colour and order can change.
- It is the only category with `is_system` set.

## What happens when it fails

The server refuses these changes, even from a superuser.

| Change | Message |
|---|---|
| Renaming Uncategorised | "Uncategorised cannot be renamed." |
| Deleting Uncategorised | "Uncategorised cannot be deleted." |
| Switching `is_system` on or off | "The is_system setting of a category cannot be changed." |
| Creating a second category with `is_system` | "Only Uncategorised can have is_system set." |

If a category's links, notes or tags can't be moved, the category is not deleted.

## Where the code is

| File (under `pocketbase/`) | What it does |
|---|---|
| `pb_migrations/1795777137_init.js` | Fields, access rules and starting categories |
| `pb_hooks/category_guard.pb.js` | Protects Uncategorised, and moves links, notes and tags |
| `pb_public/js/store.js` | Tabs, counts and each card's category |
| `pb_public/css/` | Category colours |
| `e2e/ui/categories.spec.js`, `e2e/api/categories.spec.js` (project root) | Browser and API tests, for the [test cases](../tests/categories.tests.md) |
