# Link details: test cases

Test cases for [Link details](../features/link-details.md). Automated tests are in `e2e/ui/` and
`e2e/api/`, and carry their case number in the name. **Level** is explained in the
[adding-links cases](adding-links.tests.md).

## A. Changing a link's category

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| LD-01 | Move link to another category | Open a link in Skills. Pick **Best Practices** and **Save**. Reload. | "Unsaved changes" before saving and "Saved." after. The label and tab counts change. After reloading, the link is under Best Practices and not Skills. | Browser |
| LD-02 | Close without saving | Pick another category, close the panel without saving, and open it again. | The dropdown shows the saved category. The card has not moved. | Browser |
| LD-03 | Focus next card after a move | With two links in Skills and the **Skills** tab selected, open the first, move it, save and close. | Its card is gone, and the card now in its place has focus. | Browser |
| LD-04 | Focus Menu after the last move | Search for one link on its category's tab, open it, move it, save and close. | No cards are left, and **Menu** has focus. | Browser |
| LD-05 | Keep category changed elsewhere | With the panel open, move the link from another tab. Then change the notes and **Save**. | The other tab's category is kept and shown, with no "Unsaved changes". | Browser |
| LD-06 | Change only the category | As the owner, update a link's `category`, then its `url`, `title` and `summary`. | The category changes. The others are refused. | API |

## B. Removing a link

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| LD-07 | Remove a link | With two links, open the first and **Remove link**. | The panel closes, the card goes and the card now in its place has focus. | Browser |
