# Adding links: test cases

Test cases for [Adding links](../features/adding-links.md). They come from the feature file and the
code, and are not automated yet.

**UI** cases drive the page. **API** cases call PocketBase directly, because the same rules apply to
the app, the admin UI and the API.

## A. Adding a link (happy path)

| ID | Steps | Expected |
|---|---|---|
| AL-01 | Menu, **Add a link**. Enter `https://example.com/docs`, a title and a summary. Submit. | The new card is first. **All** is selected. The status says "Added: <title>." The menu stays open. |
| AL-02 | Fill all six fields, including description, notes and a non-default category. Submit. | The link is saved with all fields. The card shows under that category tab and in **All**. |
| AL-03 | Submit with only the required fields. | Category is Uncategorised. Description and notes are empty. |
| AL-04 | Add a link while a search is typed and a category tab other than **All** is selected. | **All** is selected, the search is cleared, and the new card is visible. |
| AL-05 | After a successful add, check the form. | All text fields are empty. The category is back to Uncategorised. |
| AL-06 | Enter `  https://example.com  `, `  Title  ` and `  Summary  `. | The card shows trimmed values. |

## B. URL (address) variations

One spec with a table of inputs. Check the saved `url` and `kind` through the API after adding.

| ID | Enter | Saved as | Kind |
|---|---|---|---|
| AL-10 | `HTTPS://Example.COM` | `https://example.com/` | web |
| AL-11 | `https://example.com/docs/` | `https://example.com/docs` | web |
| AL-12 | `https://example.com:443/a` | `https://example.com/a` | web |
| AL-13 | `https://example.com:8080/a` | Port kept | web |
| AL-14 | `https://example.com/a?x=1#top` | Query and fragment kept | web |
| AL-15 | `https://www.github.com/Owner/Repo.git?tab=readme` | `https://github.com/Owner/Repo` | github |
| AL-16 | `https://github.com/Owner/Repo/` | `https://github.com/Owner/Repo` | github |
| AL-17 | `https://github.com/Owner/Repo/issues` | Unchanged | web |
| AL-18 | `https://github.com/topics/ai` | Unchanged | web |
| AL-19 | `https://github.com/Owner` | Unchanged | web |
| AL-20 | `https://example.com/Docs` | Capitals after the domain are kept | web |

Also check the card: a GitHub repo shows the repo icon and a stats line, and a web page does not.

## C. Field Validations

The page checks these before sending anything to the server.

| ID | Input | Expected |
|---|---|---|
| AL-30 | All fields empty | "Enter a full address starting with https://." under URL, and the URL field has focus |
| AL-31 | `http://example.com` | The same message |
| AL-32 | `example.com` | The same message |
| AL-33 | `https://exa mple.com` | "That address isn't valid." |
| AL-34 | `https://example.com\path` | "That address isn't valid." |
| AL-35 | `https://user:pass@example.com` | "Remove the user name and password from the address." |
| AL-36 | Valid URL, empty title | "Enter a title." under Title, and Title has focus |
| AL-37 | Valid URL and title, empty summary | "Enter a summary." |
| AL-38 | Title of only spaces | "Enter a title." |
| AL-39 | Two problems (empty URL and empty title) | Only the URL message shows, because URL is checked first |
| AL-40 | After a failure, check the fields | What you typed stays in the form, and the field has `aria-invalid` |
| AL-41 | Fix the problem and submit again | The error clears and the link is added |

## D. Checks only the server makes

| ID | Input | Expected |
|---|---|---|
| AL-50 | `https://example.com:99999` (passes the browser check) | "That address isn't valid." under URL, and the link is not saved |
| AL-51 | `https://` | "That address isn't valid." |

## E. Duplicates

| ID | Steps | Expected |
|---|---|---|
| AL-60 | Add `https://github.com/Owner/Repo`, then `https://github.com/owner/repo` | "This link is already saved." under URL |
| AL-61 | Add a repo, then `https://www.github.com/Owner/Repo.git` | The same message |
| AL-62 | Add `https://example.com`, then `HTTPS://EXAMPLE.COM/` | The same message |
| AL-63 | Add `https://example.com/docs`, then `https://example.com/Docs` | Allowed. Capitals after the domain make a different address. |
| AL-64 | Add `https://example.com`, then `https://www.example.com` | Allowed |
| AL-65 | After a duplicate is refused, check the list | There is still one card, and the form keeps what you typed |

## F. Form behaviour

| ID | Steps | Expected |
|---|---|---|
| AL-70 | Slow the server reply, then submit | While adding, the text fields are read-only and the button is `aria-disabled`. A second click adds nothing. |
| AL-71 | Submit before the links have loaded | Nothing happens |
| AL-72 | Check the category dropdown | It lists the five starting categories, with Uncategorised selected |
| AL-73 | Block the PocketBase request | "Can't reach the server." under the button, and the form keeps what you typed |
| AL-74 | Make the request return a 500 | "Couldn't add the link. Try again." |
| AL-75 | Type 130 characters into Title | The field stops at 120 (the `maxlength` attribute) |

## G. Server rules through the API

| ID | Request | Expected |
|---|---|---|
| AL-80 | Create a link with a title of 121 characters | Refused |
| AL-81 | Create a link with a 201-character summary | Refused |
| AL-82 | Create a link with no category | Saved as Uncategorised |
| AL-83 | Create a link with a title of only spaces | Refused (the hook trims it first) |
| AL-84 | Create a duplicate repo spelled with capitals | Refused with `validation_not_unique` |
| AL-85 | Create a link with `http://` | Refused with `validation_not_https` |
| AL-86 | Create a link while signed out | Refused (access rules, covered more fully under sign-in) |

## Suggested order for automating

1. AL-01, AL-02, the section B table, section C, and AL-60 to AL-64.
2. The failure-injection cases (AL-70, AL-73, AL-74), which use `page.route`.
3. The API cases in section G.

## To check before automating

- AL-75 and AL-83 only matter if the browser's `maxlength` and the server's trimming are meant to
  be part of the contract. Drop them if not.
- The length limits in the feature file match the migration (title 120, summary 200, description
  5,000, notes 10,000).
