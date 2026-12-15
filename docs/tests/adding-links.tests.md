# Adding links: test cases

Test cases for [Adding links](../features/adding-links.md). They come from the feature file and the
code. Automated tests are in `e2e/ui/` and `e2e/api/`, and carry their case number in the name.

**Title** is a few words that name the case. The Playwright test has the same title after its ID.

**Level** is how a case is run:

- **Browser**: drives the page. Everything a person sees or does, such as messages, focus, field states
  and the wiring between the page and the server, is checked here, whatever code produces it.
- **API**: calls PocketBase directly. Rules that any client can reach, such as how addresses are
  tidied, duplicates, limits and access, are checked here.

Unit tests in `tests/` test the pure functions behind these rules. They help the developer find a
bug quickly, but they are not listed here: a case describes what the owner gets, not how the code
makes it.

## A. Adding a link (happy path)

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| AL-01 | Add a link and see it first | Menu, **Add a link**. Enter `https://example.com/docs`, a title and a summary. Submit. | The new card is first. **All** is selected. The status says "Added: Title." The menu stays open. | Browser |
| AL-02 | Fill all fields | Fill all six fields, including description, notes and a non-default category. Submit. | The link is saved with all fields. The card shows under that category tab and in **All**. | Browser |
| AL-03 | Fill only required fields | Submit with only the required fields. | Category is Uncategorised. Description and notes are empty. | Browser |
| AL-04 | Clear search after adding a link | Add a link while a search is typed and a category tab other than **All** is selected. | **All** is selected, the search is cleared, and the new card is visible. | Browser |
| AL-05 | Reset form after adding | After a successful add, check the form. | All text fields are empty. The category is back to Uncategorised. | Browser |
| AL-06 | Trim spaces around fields | Enter `  https://example.com  `, `  Title  ` and `  Summary  `. | The card shows trimmed values. | Browser |

## B. URL (address) variations

Each case creates a link with the address in **Enter** and reads back what was saved. Covered by
unit tests in `tests/link_url.test.js`. AL-01 and AL-21 show in the browser that the page displays
what the server saved.

| ID | Title | Enter | Saved as | Kind | Level |
|---|---|---|---|---|---|
| AL-10 | Lower-case scheme and domain | `HTTPS://Example.COM` | `https://example.com/` | web | API |
| AL-11 | Remove trailing slash from path | `https://example.com/docs/` | `https://example.com/docs` | web | API |
| AL-12 | Remove standard port | `https://example.com:443/a` | `https://example.com/a` | web | API |
| AL-13 | Keep non-standard port | `https://example.com:8080/a` | Port kept | web | API |
| AL-14 | Keep query and fragment | `https://example.com/a?x=1#top` | Query and fragment kept | web | API |
| AL-15 | Tidy a GitHub repo address | `https://www.github.com/Owner/Repo.git?tab=readme` | `https://github.com/Owner/Repo` | github | API |
| AL-16 | Remove trailing slash from repo | `https://github.com/Owner/Repo/` | `https://github.com/Owner/Repo` | github | API |
| AL-17 | Treat repo issues page as web page | `https://github.com/Owner/Repo/issues` | Unchanged | web | API |
| AL-18 | Treat GitHub topic as web page | `https://github.com/topics/ai` | Unchanged | web | API |
| AL-19 | Treat GitHub owner as web page | `https://github.com/Owner` | Unchanged | web | API |
| AL-20 | Keep capitals after the domain | `https://example.com/Docs` | Capitals after the domain are kept | web | API |

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| AL-21 | Show repo icon and stars | Add a GitHub repo and a web page. | The repo's card has the repo icon and a stars line. The web page's card has the web icon and no stars line. | Browser |

## C. Field Validations

The page checks these before sending anything to the server. Covered by unit tests in
`tests/utils.test.js`. The message is under the field, the field has focus and `aria-invalid`, and
nothing is saved.

| ID | Title | Input | Expected | Level |
|---|---|---|---|---|
| AL-30 | Empty form asks for an address | All fields empty | "Enter a full address starting with https://." under URL, and the URL field has focus | Browser |
| AL-31 | Reject http address | `http://example.com` | The same message | Browser |
| AL-32 | Reject address without scheme | `example.com` | The same message | Browser |
| AL-33 | Reject address with a space | `https://exa mple.com` | "That address isn't valid." | Browser |
| AL-34 | Reject address with a backslash | `https://example.com\path` | "That address isn't valid." | Browser |
| AL-35 | Reject user name and password | `https://user:pass@example.com` | "Remove the user name and password from the address." | Browser |
| AL-36 | Require a title | Valid URL, empty title | "Enter a title." under Title, and Title has focus | Browser |
| AL-37 | Require a summary | Valid URL and title, empty summary | "Enter a summary." under Summary, and Summary has focus | Browser |
| AL-38 | Reject title of only spaces | Valid URL, title of only spaces | "Enter a title." | Browser |
| AL-39 | Report address before title | Two problems (empty URL and empty title) | Only the URL message shows, because URL is checked first | Browser |
| AL-40 | Keep input after a failure | After a failure, check the fields | What you typed stays in the form, and the field has `aria-invalid` | Browser |
| AL-41 | Fix the error and add | Fix the problem and submit again | The error clears and the link is added | Browser |
| AL-50 | Reject port above 65535 | `https://example.com:99999` | "That address isn't valid." under URL, and the link is not saved | Browser |
| AL-51 | Reject address without domain | `https://` | "That address isn't valid." | Browser |

## D. Duplicates

Whether two addresses count as the same is decided by the server, so most of these are API cases.
The browser only has to show the message and keep the list and form as they were.

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| AL-60 | Reject duplicate repo in the form | Add `https://github.com/Owner/Repo`, then `https://github.com/owner/repo` | "This link is already saved." under URL | Browser |
| AL-61 | Reject repo spelled another way | Add a repo, then `https://www.github.com/Owner/Repo.git` | Refused with `validation_not_unique` | API |
| AL-62 | Reject same page in other capitals | Add `https://example.com`, then `HTTPS://EXAMPLE.COM/` | Refused with `validation_not_unique` | API |
| AL-63 | Allow different capitals in path | Add `https://example.com/docs`, then `https://example.com/Docs` | Allowed. Capitals after the domain make a different address. | API |
| AL-64 | Allow www as a different page | Add `https://example.com`, then `https://www.example.com` | Allowed | API |
| AL-65 | Keep list and form after duplicate | After a duplicate is refused, check the list | There is still one card, and the form keeps what you typed | Browser |

## E. Form behaviour

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| AL-70 | Lock form while adding | Slow the server reply, then submit | While adding, the text fields are read-only and the button is `aria-disabled`. A second click adds nothing. | Browser |
| AL-71 | Ignore submit before links load | Submit before the links have loaded | Nothing happens | Browser |
| AL-72 | List starting categories | Check the category dropdown | It lists the five starting categories, with Uncategorised selected | Browser |
| AL-73 | Report unreachable server | Block the PocketBase request | "Can't reach the server." under the button, and the form keeps what you typed | Browser |
| AL-74 | Report server failure | Make the request return a 500 | "Couldn't add the link. Try again." | Browser |
| AL-75 | Limit title to 120 characters | Type 130 characters into Title | The field stops at 120 (the `maxlength` attribute) | Browser |

## F. Server rules through the API

| ID | Title | Request | Expected | Level |
|---|---|---|---|---|
| AL-80 | Refuse title over 120 characters | Create a link with a title of 121 characters | Refused | API |
| AL-81 | Refuse summary over 200 characters | Create a link with a 201-character summary | Refused | API |
| AL-82 | Default category to Uncategorised | Create a link with no category | Saved as Uncategorised | API |
| AL-83 | Refuse title of only spaces | Create a link with a title of only spaces | Refused (the hook trims it first) | API |
| AL-84 | Reject duplicate repo in other capitals | Create a duplicate repo spelled with capitals | Refused with `validation_not_unique` | API |
| AL-85 | Refuse http address | Create a link with `http://` | Refused with `validation_not_https` | API |
| AL-86 | Refuse add when signed out | Create a link while signed out | Refused (access rules, covered more fully under sign-in) | API |

## Not covered here

The length limits in the feature file match the migration (title 120, summary 200, description
5,000, notes 10,000). AL-75 and AL-80 to AL-83 check the title and summary limits. The description
and notes limits are not tested.
