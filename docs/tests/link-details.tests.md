# Link details: test cases

Test cases for [Link details](../features/link-details.md). Automated tests are in `e2e/` and carry
their case number in the name. **Level** is explained in the
[adding-links cases](adding-links.tests.md).

## A. Changing a link's category

| ID | Level | Steps | Expected |
|---|---|---|---|
| LD-01 | Browser | Open a link in Skills. Pick **Best Practices** and **Save**. Reload. | "Unsaved changes" before saving and "Saved." after. The label and tab counts change. After reloading, the link is under Best Practices and not Skills. |
| LD-02 | Browser | Pick another category, close the panel without saving, and open it again. | The dropdown shows the saved category. The card has not moved. |
| LD-03 | Browser | With two links in Skills and the **Skills** tab selected, open the first, move it, save and close. | Its card is gone, and the card now in its place has focus. |
| LD-04 | Browser | Search for one link on its category's tab, open it, move it, save and close. | No cards are left, and **Menu** has focus. |
| LD-05 | Browser | With the panel open, move the link from another tab. Then change the notes and **Save**. | The other tab's category is kept and shown, with no "Unsaved changes". |
| LD-06 | API | As the owner, update a link's `category`, then its `url`, `title` and `summary`. | The category changes. The others are refused. |

## B. Removing a link

| ID | Level | Steps | Expected |
|---|---|---|---|
| LD-07 | Browser | With two links, open the first and **Remove link**. | The panel closes, the card goes and the card now in its place has focus. |
