# Tags: test cases

Test cases for [Tags](../features/tags.md). Automated tests are in `e2e/ui/` and `e2e/api/`, and
carry their case number in the name. **Level** is explained in the [adding-links cases](adding-links.tests.md).

## A. Names and categories

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-01 | Create a tag | Create a tag in Skills with spaces around its name. | It is saved in Skills, with the spaces removed. | API |
| TG-02 | Refuse a blank name | Create a tag whose name is only spaces. | Refused, with a message about `name` | API |
| TG-03 | Limit the name to 80 characters | Create a tag with an 80-character name, then one with 81. | The first is saved. The second is refused. | API |
| TG-04 | Refuse a duplicate name | Create a tag. Create another with its name in other capitals, then one with its name in another category. | Both are refused, with a message about `name`. | API |
| TG-05 | Refuse a tag with no category | Create a tag without a category. | Refused, with a message about `category` | API |
| TG-06 | Rename a tag | As the owner, change a tag's name. | The new name is saved. | API |
| TG-07 | Refuse changing a tag's category | Change a tag's category, as the owner and as a superuser. | Both are refused: "A tag's category cannot be changed." | API |

## B. Links

Tags on notes are in the [notes cases](notes.tests.md).

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-08 | Tag a link | Create a link with two tags from its category. Take one off, then the other. | Both are saved, then one, then none. | API |
| TG-09 | Refuse a link tag from another category | Create a link in Skills with a tag from Skills and one from Orchestration. Then put both on an existing link in Skills. | Both are refused: "Choose tags from the same category." | API |
| TG-10 | Clear the tags to move a link | Move a tagged link to another category. Then move it again, clearing its tags in the same request. | The first is refused and nothing changes. The second is saved. | API |
| TG-14 | Limit a link to 20 tags | Create a link with 20 tags, then one with 21. | The first is saved. The second is refused, with a message about `tags`. | API |

## C. Deleting

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-11 | Delete a tag | Put two tags on a link and a note. Delete one of the tags. | The link and the note are still there, in the same category, with only the other tag. | API |
| TG-12 | Move tags when a category is deleted | Create a category with two tags, a link and a note that have both, and an untagged note. Delete the category. | The tags, the link and both notes are now in Uncategorised. The link and the tagged note keep both tags. | API |

## D. Access

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-13 | Refuse signed-out access to tags | Signed out, list, read, create, rename and delete tags. | The list is empty, the rest are refused and nothing changes. | API |

## E. Managing tags in the app

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-20 | Add a tag to a category | In Skills, open **Manage tags** (the tag button beside the search box), type a name and choose **Add**. | It is listed with "0 links" and the box is empty. It is in the tag row in Skills, also after a reload, and not in Orchestration. | Browser |
| TG-21 | Report a name already used | Add a tag in Skills. In Orchestration, add one with the same name in capitals. | "There is already a tag with that name. Names are shared by all categories." What was typed stays. | Browser |
| TG-22 | Ask for a name | Choose **Add** with only spaces in the box. | "Enter a name for the tag.", with focus in the box | Browser |
| TG-23 | Rename a tag | Rename a tag that is on a link. | The box opens with the old name. After saving, focus is on **Rename**, and the tag row and the card show the new name. | Browser |
| TG-24 | Delete a tag | Put two tags on a link. Delete one in **Manage tags**. | It asks first: it comes off 1 link, and nothing else is deleted. After confirming, the tag is gone and the card shows only the other tag. | Browser |
| TG-25 | Cancel deleting a tag | Choose **Delete** on a tag, then **Cancel**. | Focus is on **Cancel** while it asks. The tag stays, with focus on **Rename**. | Browser |

## F. Tagging links in the app

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-26 | Add a link with two tags | Add a link in Skills, ticking two of its tags. | The card shows both tags, also after a reload. | Browser |
| TG-27 | Offer only the tags of the chosen category | In the add form, choose Skills and tick a tag. Choose Orchestration, then Skills again. | The tag is offered only under Skills, and is no longer ticked on returning. | Browser |
| TG-28 | Change a link's tags | Open a tagged link. Untick its tag, tick another and save. | "Unsaved changes" before saving. The card shows only the new tag, also after a reload. | Browser |
| TG-29 | Moving a link takes its tags off | Open a tagged link in Skills. Pick Orchestration, then Skills again. Pick Orchestration and save. | The tag is back and nothing is unsaved after returning to Skills. After saving, the link is in Orchestration with no tags. | Browser |

## G. Filtering by tag

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| TG-30 | Filter links by a tag | With a tagged and an untagged link in Skills, choose the tag in the tag row. Choose it again. | Only the tagged link shows, then both. | Browser |
| TG-31 | Changing category clears the tag filter | Choose a tag that no link has. Go to All, then back to Skills. | "No links have this tag yet." On All the links show. Back in Skills the tag is not selected. | Browser |
| TG-32 | Hide the tag row on All | Look for **Manage tags** on All, then in Skills. | It shows only in Skills. | Browser |
