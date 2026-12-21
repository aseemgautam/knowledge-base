# Notes: test cases

Test cases for [Notes](../features/notes.md). Automated tests are in `e2e/ui/` and `e2e/api/`, and
carry their case number in the name. **Level** is explained in the [adding-links cases](adding-links.tests.md).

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

## E. The notes view

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-20 | Switch between links and notes | Add a link and a note in Skills. Choose **Notes**, then **Links**. | The heading and cards follow the switch. **New note** shows only under Notes. | Browser |
| NT-21 | Count notes in the tabs | Under Notes, add a note to Orchestration. Switch to Links. | The tab's number goes up by one under Notes, and does not under Links. | Browser |
| NT-22 | Say when there are no notes | Under Notes, search for something no note has. | "No notes match your search." | Browser |

## F. Adding notes in the app

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-23 | Add a note | Under Notes in Skills, choose **New note**. Enter a title and two paragraphs, with spaces around both, and save. | The panel starts in Skills with no **Remove note**. After saving it says "Saved.", shows the title and offers **Remove note**. The card is first, also after a reload, and its text is trimmed. | Browser |
| NT-24 | Ask for a title and text | Save an empty note. Then enter a title and only spaces for the text, and save. | "Enter a title.", with focus in the title. Then "Enter some text.", with focus in the text. | Browser |
| NT-25 | Refuse a bad source address | Enter an `http://` source and save. | "Enter a full address starting with https://.", with focus in the source. What was typed stays. | Browser |
| NT-26 | Start in the chosen category | Choose **New note** in Orchestration, then on All. | The category is Orchestration, then Uncategorised. | Browser |
| NT-27 | Show a new note even if it is filtered out | Search for something else in Skills, then add a note to Orchestration. | The search is cleared, **All** is chosen and the new card shows. | Browser |

## G. Changing and removing notes in the app

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-28 | Edit a note | Open a note. Change its text and add a source. | "Unsaved changes" before saving. After saving, its card shows the new text and an arrow that opens the source. | Browser |
| NT-29 | Close without saving | Change a note's text and close the panel. Open it again. | The card and the panel still have the old text, with nothing unsaved. | Browser |
| NT-30 | Remove a note | Remove the newest of two notes. | The panel closes, the card goes and focus is on the other card. | Browser |
| NT-31 | Show no source arrow without a source | Add a note with no source. | Its card has no arrow. | Browser |
| NT-37 | Keep a new note when closed with the button | Choose **New note**. Fill every field and pick another category. Close the panel and choose **New note** again. | Everything typed is still there, in the same category. | Browser |
| NT-38 | Keep a new note when closed by tapping outside | Choose **New note** and enter a title. Tap outside the panel, then choose **New note** again. | The title is still there. | Browser |
| NT-39 | Keep a new note while reading a saved one | Start a new note and close it. Open a saved note and close it. Choose **New note**. | The saved note showed its own text. The new note has what was typed. | Browser |
| NT-40 | Start an empty note after saving one | Save a new note, close the panel and choose **New note**. | The title and text are empty. | Browser |

## H. Searching notes

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-32 | Search the title and the text | Add one note with a word in its title and another with a word in its text. Search for each word. | Each search finds only its own note. | Browser |

## I. Tags on notes in the app

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| NT-33 | Tag a note | Add a note with two tags. Take one off. | The card shows both, then one, also after a reload. | Browser |
| NT-34 | Moving a note takes its tags off | Open a tagged note. Pick another category, then the first again. Pick the other category and save. | The tags are hidden, then back and ticked with nothing unsaved. After saving, the note has no tags. | Browser |
| NT-35 | Keep the tag when switching view | Choose a tag under Notes in Skills, and again under Links. Switch views. | The tag stays chosen. Its number and the cards follow the view. | Browser |
| NT-36 | Count notes in Manage tags | Tag a note. Open **Manage tags**, then delete the tag. | It lists "0 links · 1 note" and asks "It comes off 1 note. Nothing else is deleted." The note stays, with no tag. | Browser |
