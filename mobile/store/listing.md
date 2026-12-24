# Store listing

Copy each block into App Store Connect or Google Play. Pictures are in `iphone`, `ipad` and `android`, numbered in order.

## App Store

**Name** (30)

```name
Weekling: Weekly Life Planner
```

**Subtitle** (30)

```subtitle
Plan your life, not your job
```

**Promotional text** (170)

```promo
Make room for your people, your home, your projects and your rest. See what really fits in a week, and start fresh every Monday.
```

**Keywords** (100)

```keywords
habit tracker,to do list,journal,goals,routine,mood,reminders,family,tasks,organizer,home,agenda
```

**Description** (4000)

```description
Work already has a calendar. Weekling is for everything else: your people, your home, your projects and your rest.

Write down what you want to do this week. Sort it, one thing at a time. Then put it on a day, and see if it really fits.

SEE WHAT FITS
Set how much of each day is yours after work and other commitments. Each day shows how full it is, so you know when to move something or let it go.

SORT WHAT MATTERS
Everything goes in one of three piles: has to happen, want to happen, or can wait.

FILL A RING FOR EACH HABIT
One ring per habit, one segment per day. Pick days for a habit and it shows up in your week.

REMEMBER THE WEEK
Note your mood, write a few lines a day, and wrap up the week with what worked and what to try next.

KEEP YOUR LISTS
A place for the lists that don't belong to a day.

GET A NUDGE, ONLY WHEN IT HELPS
A daily reminder on days with something on your list, and a weekend nudge to plan the next week. Both are optional and you choose the times.

ON YOUR PHONE AND COMPUTER
Sign in to the same account on your phone or at weekling.co, and your weeks are there.

No ads. No tracking. Delete your account and everything in it whenever you like.
```

**Links**
- Support: https://weekling.co/support.html
- Marketing: https://weekling.co
- Privacy policy: https://weekling.co/privacy.html

**Categories**: Productivity, then Lifestyle

**Age rating**: answer "None" or "No" to every content question. Not in the Kids category.

**App privacy answers**: data is collected, none is used for tracking.

| Data | Linked to the person | Why |
| --- | --- | --- |
| Name, email address | Yes | App functionality |
| User ID | Yes | App functionality |
| Other user content (plans, notes, habits, moods, lists) | Yes | App functionality |
| Customer support (help page messages) | No | App functionality |

Check these against Firebase's own data disclosure page just before submitting, because its list changes.

**Notes for the reviewer** (add the test account in App Store Connect only, never in this file)

```review
Weekling needs an account because it saves each person's weeks and shows them on their other devices. Please use the test account provided.

To look around quickly: on the Week page choose "See a sample week", or tap "How it works" at the top for the tour.
Reminders: Account > Reminders. They are scheduled on the device.
Delete the account: Account > Delete my account.
```

## Google Play

**App name** (30): same as the App Store name

**Short description** (80)

```short
A weekly planner for your people, home, projects and rest. Not your job.
```

**Full description** (4000): same as the App Store description

**Feature graphic**: `google-feature.png`. **Icon**: `../../brand/app-icon.png`, resized to 512 by 512.

**Data safety**: name, email, user ID and other user content are collected for app functionality and account management, encrypted in transit, not shared. People can ask for deletion at https://weekling.co/delete-account.html

## Before submitting

- Apple sign-in has to be working (App Review rule 4.8).
- Make a Google account just for reviewers, with no two-step prompt that would lock them out.
- Search both stores for the name.
- Retake the pictures if the app's look has changed: `npm run shots`.
