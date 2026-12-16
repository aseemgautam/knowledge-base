# Notes: test cases

Test cases for [Notes](../features/notes.md). Automated tests are in `e2e/api/`, and carry their case
number in the name. **Level** is explained in the [adding-links cases](adding-links.tests.md).

## A. Title and text

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-01 | Add a note | Create a note with only a title and two paragraphs of text, with spaces around both. | It is saved trimmed, with the paragraphs kept, in Uncategorised, with no source and no tags. | API |
| NT-02 | Refuse a note with no title | Create a note whose title is only spaces. | Refused, with a message about `title` | API |
| NT-03 | Refuse a note with no text | Create a note whose text is only spaces and line breaks. | Refused, with a message about `text` | API |
| NT-04 | Limit the title to 120 characters | Create a note with a 120-character title, then one with 121. | The first is saved. The second is refused. | API |
| NT-05 | Limit the text to 10,000 characters | Create a note with 10,000 characters of text, then one with 10,001. | The first is saved. The second is refused. | API |

## B. Source address

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-06 | Tidy the source address | Create a note with the source `https://Example.COM:443/thread/`, with spaces around it. | Saved as `https://example.com/thread` | API |
| NT-07 | Refuse a bad source address | Create notes with an `http://` source, a source with a space in it and a source with a password in it. | Each is refused, with the same reason a link would get. | API |
| NT-08 | Allow two notes from one source | Create two notes with the same source. | Both are saved. | API |

## C. Changing and removing

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-09 | Edit a note | As the owner, change a note's title and text and clear its source. | All three are saved. | API |
| NT-10 | Refuse a note tag from another category | Create a note in Orchestration with a tag from Skills. Then move a tagged note out of Skills, without and then with clearing its tags. | The first two are refused: "Choose tags from the same category." The last is saved. | API |
| NT-11 | Remove a note | As the owner, delete a note. | It is gone. | API |

## D. Access

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-12 | Refuse signed-out access to notes | Signed out, list, read, create, edit and delete notes. | The list is empty, the rest are refused and nothing changes. | API |
