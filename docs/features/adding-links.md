# Adding links

## Purpose

Saves a GitHub repo or web page with enough detail to recognise it later.

## How it behaves

**The form**

**Menu**, then **Add a link**.

| Field | Required | Longest |
|---|---|---|
| URL | Yes | |
| Title | Yes | 120 characters |
| Summary | Yes | 200 characters |
| Description | No | 5,000 characters |
| Notes | No | 10,000 characters |
| Category | Starts at Uncategorised | |
| Tags | No. Shown if the category has [tags](tags.md) | 20 tags |

- You type the title and summary. Nothing is read from the page.
- Spaces around the URL, title and summary are removed.
- The button works once your links have loaded. While a link is being added, the text fields can't
  be edited.
- After adding, the new card is first, **All** is selected, the search and form are cleared, the
  menu stays open and it says "Added: " followed by the title.

**Accepted addresses**

Only `https` addresses, with no user name, password, spaces or backslashes. The server tidies each
one before saving:

- `https` and the domain are lower-cased, and the standard port, `:443`, is removed.
- A bare domain ends with `/`. A longer path does not.
- What follows `?` or `#` is kept, except on a GitHub repo.
- A GitHub repo is saved as `https://github.com/Owner/Repo`.

| You enter | Saved as | Kind |
|---|---|---|
| `HTTPS://Example.COM` | `https://example.com/` | Web page |
| `https://example.com/docs/` | `https://example.com/docs` | Web page |
| `https://www.github.com/Owner/Repo.git?tab=readme` | `https://github.com/Owner/Repo` | GitHub repo |
| `https://github.com/Owner/Repo/issues` | Unchanged | Web page |

A GitHub repo is an owner and a repo name, nothing more. GitHub's own pages, such as
`github.com/topics/ai`, are web pages. The kind decides a card's icon and whether it has
[GitHub stats](github-stats.md).

**Duplicates**

Addresses are compared after tidying. Capitals don't make a different GitHub repo. For web pages,
capitals after the domain and a leading `www.` do make a different address.

The address rules apply to the app, the admin UI and the API.

## What happens when it fails

What you typed stays in the form.

| Message | Shown under | Reason |
|---|---|---|
| "Enter a full address starting with https://." | URL | Missing, or not `https` |
| "That address isn't valid." | URL | It can't be read as an address |
| "Remove the user name and password from the address." | URL | It holds sign-in details |
| "This link is already saved." | URL | Duplicate |
| "Enter a title." | Title | Empty |
| "Enter a summary." | Summary | Empty |
| "Can't reach the server." | The button | The app got no reply |
| "Couldn't add the link. Try again." | The button | Any other failure |

## Where the code is

| File (under `pocketbase/` unless shown) | What it does |
|---|---|
| `pb_public/js/components/addForm.js` | The form |
| `pb_public/js/utils.js` | Checks in the browser and the messages shown |
| `pb_hooks/lib/link_url.js` | Reading and tidying addresses |
| `pb_hooks/link_rules.pb.js` | Applies the rules, finds duplicate repos and sets defaults |
| `pb_migrations/1795777137_init.js` | Fields, length limits and unique addresses |
| `tests/link_url.test.js`, `tests/utils.test.js` (project root) | Unit tests |
| `e2e/ui/adding-links.spec.js`, `e2e/api/adding-links.spec.js` (project root) | Browser and API tests, for the [test cases](../tests/adding-links.tests.md) |

Some rules and messages are in both the browser and the server (`utils.js` and `link_url.js`).
Length limits are in both `index.html` and the migration. Change each pair together.
