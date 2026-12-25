# Sign-in: test cases

Test cases for [Sign-in](../features/sign-in.md). Automated tests are in `e2e/ui/` and `e2e/api/`,
and carry their case number in the name. **Level** is explained in the
[adding-links cases](adding-links.tests.md).

The server allows only a few sign-in attempts every few seconds. The browser tests that sign in are
kept few and in an order that stays under the limit. SI-11 runs last among them, on purpose, and the
API tests never sign in: they use the sign-in that the setup saved.

## A. Signing in and out

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| SI-01 | Show sign-in screen | Open the app signed out. | The sign-in screen shows Email, Password, **Sign in** and the version, such as `v1.0.0`. There is no **Menu** and no card. | Browser |
| SI-02 | Sign in | Enter the right email and password. Submit. | The sign-in screen is replaced by the links. | Browser |
| SI-03 | Stay signed in on reload | Signed in, reload. | Still signed in. | Browser |
| SI-04 | Sign out | **Menu**, then **Sign out**. Then reload. | The sign-in screen shows, with no cards. It still shows after the reload. | Browser |
| SI-05 | Sign out other tabs | Open the app in two tabs. Sign out in one. | The other tab shows the sign-in screen. | Browser |
| SI-06 | Drop a rejected saved sign-in | Open the app with a saved sign-in that the server does not accept. | The sign-in screen shows. | Browser |
| SI-07 | Show and hide password | Signed out, type a password. Press the eye icon, then press it again. | The password starts hidden. The first press shows it, and the second hides it. The icon changes each time, and its label switches between "Show password" and "Hide password". The typed text stays and nothing is sent. | Browser |
| SI-08 | Toggle password by keyboard | Signed out, type a password. Press Tab, then Enter, then Space. | Tab moves to the eye icon. Enter shows the password and Space hides it. The typed text stays and nothing is sent. | Browser |

## B. When it fails

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| SI-10 | Report wrong password | Enter the right email and a wrong password. | "Email or password is incorrect." | Browser |
| SI-11 | Report too many attempts | Submit wrong details until the server refuses. | "Too many attempts. Wait a few seconds." | Browser |
| SI-12 | Report unreachable server | Make the sign-in request fail to connect. | "Can't reach the server." | Browser |
| SI-13 | Report server failure | Make the sign-in request return a 500. | "Couldn't sign in. Try again." | Browser |
| SI-14 | Flag empty fields | Submit with both fields empty. | The browser flags the empty field. Nothing is sent. | Browser |
| SI-15 | Retry after links fail to load | Signed in, make the links request fail. Then let it work and press **Try again**. | "Couldn't load your links." and the owner is still signed in. After **Try again**, the tabs show. | Browser |

## C. Who can do what

These are the rows of the table in the feature file. The server enforces them, so each is checked
through the API.

| ID | Title | Steps | Expected | Level |
|---|---|---|---|---|
| SI-20 | Hide data when signed out | Signed out, list links and categories while a link exists. | An empty list for each | API |
| SI-21 | Refuse changes when signed out | Signed out, change and delete a link. | Both refused, and the link is unchanged | API |
| SI-22 | Refuse stats set by hand | As the owner, create a link with `stars`, and update a link's `stars`. | Both refused, and the link has no stars | API |
| SI-23 | Refuse owner category changes | As the owner, create, change and delete a category. | All refused, and the category is unchanged | API |
| SI-24 | Refuse sign-up | Create a user without signing in. | Refused (there is no sign-up) | API |
| SI-25 | Refuse stats update when signed out | Signed out, start a stats update. | Refused with 401 | API |
| SI-26 | Report missing token, then wait | As the owner, start a stats update on a server with no GitHub token, then again at once. | The first says the token isn't set up (503). The second says to wait (429). | API |

## Not covered here

- Renewal of a sign-in each time the app opens, beyond SI-06.
- The 5-day length of a sign-in.
- The superuser rows of the table. Superusers use the admin UI, which PocketBase tests.
