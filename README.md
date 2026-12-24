# Weekling

**Try it: https://mconrad-svg.github.io/weekling/**

A weekly planner and journal built around a ring of seven segments, one per day. Clear your head against a seven-minute timer, sort thoughts one card at a time, place them in day columns that show how much room is left, fill habit rings, note moods and wrap up the week.

Everything is in `index.html`, with no build step. Opened as a plain web page it saves in that browser only. As a Claude artifact it saves to the signed-in person's private storage. Google Calendar and Outlook events can be shown beside the cards through the person's own Claude connectors; they are read live and never stored, and a card is written to a calendar only when the person asks. Weeks saved by the first version are converted when opened.

`brand/` holds the logo: `logo-on-dark`, `logo-on-light`, `logo-one-color`, `mark` and `app-icon`. Colors: teal `#0d4548`, yolk `#ffc933`, coral `#ff6a4d`, cream `#fff6df`. Typeface: Figtree.
