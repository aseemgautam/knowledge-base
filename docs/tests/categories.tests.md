# Categories: test cases

Test cases for [Categories](../features/categories.md). Automated tests are in `e2e/ui/` and
`e2e/api/`, and carry their case number in the name. **Level** is explained in the
[adding-links cases](adding-links.tests.md).

Superusers change categories, so the API cases use a superuser's token.

## A. The starting set

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| CA-01 | List starting categories | As the owner, list the categories sorted by `sort_order`. | Orchestration (blue), Context & Memory (purple), Skills (green), Best Practices (orange) and Uncategorised (grey), in that order. Only Uncategorised has `is_system`. | API |
| CA-10 | Show category tabs | Open the app. | The tabs are **All**, then the five categories in that order, each with a count in brackets. | Browser |

## B. Protecting Uncategorised

The server refuses these even from a superuser.

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| CA-02 | Refuse renaming Uncategorised | Rename Uncategorised. | Refused: "Uncategorised cannot be renamed." | API |
| CA-03 | Refuse deleting Uncategorised | Delete Uncategorised. | Refused: "Uncategorised cannot be deleted." It is still there. | API |
| CA-04 | Refuse switching is_system off | Switch `is_system` off on Uncategorised. | Refused: "The is_system setting of a category cannot be changed." | API |
| CA-05 | Refuse switching is_system on | Switch `is_system` on for another category. | The same message | API |
| CA-06 | Refuse a second is_system category | Create a category with `is_system` set. | Refused: "Only Uncategorised can have is_system set." | API |
| CA-07 | Allow Uncategorised colour change | Change the colour and `sort_order` of Uncategorised. | Allowed. The test puts them back. | API |

## C. Other changes

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| CA-08 | Refuse duplicate category name | Create a category named `Skills`. | Refused, with a message about `name` | API |
| CA-09 | Move links when a category is deleted | Create a category and a link in it. Delete the category. | The delete succeeds, and the link is now in Uncategorised. | API |

## Not covered here

- A category's links not moving when the delete fails. It needs a way to make the delete fail.
- Who may change categories is in the [sign-in cases](sign-in.tests.md) (SI-23).
