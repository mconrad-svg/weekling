# Weekling

*Plan your life, not your job.*

**Try it: https://mconrad-svg.github.io/weekling/**

A weekly planner and journal for life outside work, built around a ring of seven segments, one per day. Write down what you want to do this week, sort it one card at a time, place the cards in day columns that show how much room is left in the part of the day that is yours, fill habit rings, note moods and wrap up the week.

Everything is in `index.html`, with no build step. The website asks people to sign in and saves to their account; with accounts turned off it saves in that browser only. `account.js` and `account.css` are built from `mobile/src` with `npm run web`; `firebase-config.js` turns accounts on. As a Claude artifact it saves to the signed-in person's private storage. Weeks saved by the first version are converted when opened.

`mobile/` turns the same page into the iPhone and Android apps, with optional Google and Apple sign-in. See `mobile/README.md`.

`brand/` holds the logo: `logo-on-dark`, `logo-on-light`, `logo-one-color`, `mark` and `app-icon`. Colors: teal `#0d4548`, yolk `#ffc933`, coral `#ff6a4d`, cream `#fff6df`. Typeface: Figtree.
