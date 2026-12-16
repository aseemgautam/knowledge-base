# Tags: test cases

Test cases for [Tags](../features/tags.md). Automated tests are in `e2e/api/`, and carry their case
number in the name. **Level** is explained in the [adding-links cases](adding-links.tests.md).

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
