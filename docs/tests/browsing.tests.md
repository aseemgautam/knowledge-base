# Browsing: test cases

Test cases for [Browsing](../features/browsing.md). Automated tests are in `e2e/ui/`, and carry their
case number in the name. **Level** is explained in the [adding-links cases](adding-links.tests.md).

## A. Header

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| BR-01 | Keep header on one row on phones | Signed in, open the app at 375px wide, then at 320px. | The name, the menu button and the dark mode button are on one row, and the page does not scroll sideways. Both buttons are at least 44px wide and high. | Browser |
| BR-02 | Show only the menu icon on phones | Signed in, open the app at 375px wide. Press the menu button. | The button shows its icon without the text, and is still named "Menu" for screen readers. The menu opens. | Browser |
| BR-03 | Show menu icon and text on larger screens | Signed in, open the app at 1280px wide. | The menu button shows its icon and the text "Menu". | Browser |

## Not covered here

- Categories, search, cards, panels and dark mode, which have no written cases yet.
