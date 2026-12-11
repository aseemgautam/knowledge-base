# Adding links: test cases

Test cases for [Adding links](../features/adding-links.md). They come from the feature file and the
code. Automated browser tests are in `e2e/` and carry their case number in the name.

**Level** is where a case is best tested:

- **Unit**: a pure function, in `tests/`. Fast, and no server needed.
- **API**: calls PocketBase directly, because the same rules apply to the app, the admin UI and the
  API.
- **Browser**: drives the page. Keep these for what only the page can show, such as focus, messages
  on screen and the wiring between the page and the server.

## A. Adding a link (happy path)

| ID | Level | Steps | Expected |
|---|---|---|---|
| AL-01 | Browser | Menu, **Add a link**. Enter `https://example.com/docs`, a title and a summary. Submit. | The new card is first. **All** is selected. The status says "Added: <title>." The menu stays open. |
| AL-02 | Browser | Fill all six fields, including description, notes and a non-default category. Submit. | The link is saved with all fields. The card shows under that category tab and in **All**. |
| AL-03 | Browser | Submit with only the required fields. | Category is Uncategorised. Description and notes are empty. |
| AL-04 | Browser | Add a link while a search is typed and a category tab other than **All** is selected. | **All** is selected, the search is cleared, and the new card is visible. |
| AL-05 | Browser | After a successful add, check the form. | All text fields are empty. The category is back to Uncategorised. |
| AL-06 | Browser | Enter `  https://example.com  `, `  Title  ` and `  Summary  `. | The card shows trimmed values. |

## B. URL (address) variations

The tidying is a pure function, so test it with a table of inputs in `tests/link_url.test.js`. AL-01
proves in the browser that the page saves what the function returns.

| ID | Level | Enter | Saved as | Kind |
|---|---|---|---|---|
| AL-10 | Unit | `HTTPS://Example.COM` | `https://example.com/` | web |
| AL-11 | Unit | `https://example.com/docs/` | `https://example.com/docs` | web |
| AL-12 | Unit | `https://example.com:443/a` | `https://example.com/a` | web |
| AL-13 | Unit | `https://example.com:8080/a` | Port kept | web |
| AL-14 | Unit | `https://example.com/a?x=1#top` | Query and fragment kept | web |
| AL-15 | Unit | `https://www.github.com/Owner/Repo.git?tab=readme` | `https://github.com/Owner/Repo` | github |
| AL-16 | Unit | `https://github.com/Owner/Repo/` | `https://github.com/Owner/Repo` | github |
| AL-17 | Unit | `https://github.com/Owner/Repo/issues` | Unchanged | web |
| AL-18 | Unit | `https://github.com/topics/ai` | Unchanged | web |
| AL-19 | Unit | `https://github.com/Owner` | Unchanged | web |
| AL-20 | Unit | `https://example.com/Docs` | Capitals after the domain are kept | web |

Also check the card (Browser): a GitHub repo shows the repo icon and a stats line, and a web page
does not.

## C. Field Validations

The page checks these before sending anything to the server. The messages come from a pure function
(Unit). Only the cases about focus, `aria-invalid` and what stays in the form need the browser.

| ID | Level | Input | Expected |
|---|---|---|---|
| AL-30 | Browser | All fields empty | "Enter a full address starting with https://." under URL, and the URL field has focus |
| AL-31 | Unit | `http://example.com` | The same message |
| AL-32 | Unit | `example.com` | The same message |
| AL-33 | Unit | `https://exa mple.com` | "That address isn't valid." |
| AL-34 | Unit | `https://example.com\path` | "That address isn't valid." |
| AL-35 | Unit | `https://user:pass@example.com` | "Remove the user name and password from the address." |
| AL-36 | Browser | Valid URL, empty title | "Enter a title." under Title, and Title has focus |
| AL-37 | Unit | Valid URL and title, empty summary | "Enter a summary." |
| AL-38 | Unit | Title of only spaces | "Enter a title." |
| AL-39 | Unit | Two problems (empty URL and empty title) | Only the URL message shows, because URL is checked first |
| AL-40 | Browser | After a failure, check the fields | What you typed stays in the form, and the field has `aria-invalid` |
| AL-41 | Browser | Fix the problem and submit again | The error clears and the link is added |
| AL-50 | Unit | `https://example.com:99999` | "That address isn't valid." under URL, and the link is not saved |
| AL-51 | Unit | `https://` | "That address isn't valid." |

## D. Duplicates

Whether two addresses count as the same is a pure function plus a database rule, so most of these
are API cases. The browser only has to show the message and keep the list and form as they were.

| ID | Level | Steps | Expected |
|---|---|---|---|
| AL-60 | Browser | Add `https://github.com/Owner/Repo`, then `https://github.com/owner/repo` | "This link is already saved." under URL |
| AL-61 | API | Add a repo, then `https://www.github.com/Owner/Repo.git` | The same message |
| AL-62 | API | Add `https://example.com`, then `HTTPS://EXAMPLE.COM/` | The same message |
| AL-63 | API | Add `https://example.com/docs`, then `https://example.com/Docs` | Allowed. Capitals after the domain make a different address. |
| AL-64 | API | Add `https://example.com`, then `https://www.example.com` | Allowed |
| AL-65 | Browser | After a duplicate is refused, check the list | There is still one card, and the form keeps what you typed |

## E. Form behaviour

| ID | Level | Steps | Expected |
|---|---|---|---|
| AL-70 | Browser | Slow the server reply, then submit | While adding, the text fields are read-only and the button is `aria-disabled`. A second click adds nothing. |
| AL-71 | Browser | Submit before the links have loaded | Nothing happens |
| AL-72 | Browser | Check the category dropdown | It lists the five starting categories, with Uncategorised selected |
| AL-73 | Browser | Block the PocketBase request | "Can't reach the server." under the button, and the form keeps what you typed |
| AL-74 | Browser | Make the request return a 500 | "Couldn't add the link. Try again." |
| AL-75 | Browser | Type 130 characters into Title | The field stops at 120 (the `maxlength` attribute) |

## F. Server rules through the API

| ID | Level | Request | Expected |
|---|---|---|---|
| AL-80 | API | Create a link with a title of 121 characters | Refused |
| AL-81 | API | Create a link with a 201-character summary | Refused |
| AL-82 | API | Create a link with no category | Saved as Uncategorised |
| AL-83 | API | Create a link with a title of only spaces | Refused (the hook trims it first) |
| AL-84 | API | Create a duplicate repo spelled with capitals | Refused with `validation_not_unique` |
| AL-85 | API | Create a link with `http://` | Refused with `validation_not_https` |
| AL-86 | API | Create a link while signed out | Refused (access rules, covered more fully under sign-in) |

## Suggested order for automating

1. Browser: AL-01, AL-02, AL-30, AL-36, AL-40, AL-41 and AL-60.
2. The failure-injection cases (AL-70, AL-73, AL-74), which use `page.route`.
3. The API cases in sections D and F.
4. Unit: add any Unit case above that `tests/` doesn't cover yet.

## To check before automating

- AL-75 and AL-83 only matter if the browser's `maxlength` and the server's trimming are meant to
  be part of the contract. Drop them if not.
- The length limits in the feature file match the migration (title 120, summary 200, description
  5,000, notes 10,000).
