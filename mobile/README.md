# Weekling for iPhone and Android, and accounts everywhere

The apps show the same `index.html` as the website. `src/` adds sign-in, private storage and offline use around it, for the apps and the website. One account shows the same weeks on all of them.

| | Where weeks are kept |
|---|---|
| Builds without the Firebase files (testing only) | On that device only |
| Google or Apple sign-in | Firebase, under that person's id, with a copy on each signed-in device for offline use |

`firestore.rules` is what keeps people's weeks apart: an account can reach only its own, and only in the expected shape.

## Store listing

`store/listing.md` has the text for both stores, and `npm run shots` retakes the pictures from the app.

## Feedback

`support.html` saves messages to the `feedback` collection. Read them in the Firebase console, under Firestore Database. The rules let anyone send one and nobody else read them.

## How many people come back

Look in the Firebase console, under Firestore Database, in `counts`. There is one entry for each week people began, such as `2026-12-28`. In it, `week_01` is how many people from that group have planned at least one week, `week_02` at least two, and so on. A week counts once something is on a day.

## Reminders

The phone apps can remind people each morning, afternoon and evening of what they planned for that part of the day, if it isn't done, and, at the weekend, to plan the next week (`src/reminders*.js`). The phone schedules them itself, two weeks ahead, and refreshes them whenever Weekling is used. The website has none.

## Turning on accounts

Until the Firebase files exist, the apps open without sign-in and save on the device, for testing only. Never publish such a build.

1. **Firebase** (console.firebase.google.com): create a project. Build > Firestore Database > create it in production mode; choose the location carefully, it can't be changed.
2. **Add two apps** to the project, one iOS and one Android, both with the id `app.weekling.planner`. The id is permanent once the app is in a store.
3. **Authentication > Sign-in method**: turn on Google and Apple. Add a support email when asked.
4. **Apple** (developer.apple.com, paid membership): register the app id `app.weekling.planner` with *Sign in with Apple*. For Apple sign-in on Android and the website, also create a Services ID and a key, and enter them in Firebase's Apple settings with the return address Firebase shows.
5. **Android fingerprints**: in Firebase's Android app settings, add the SHA-1 and SHA-256 of the key used to sign the app. For the store version these are in Play Console under app signing. Google sign-in fails on Android without them.
6. **Download the files again** after steps 3 and 5: `google-services.json` and `GoogleService-Info.plist`. In GitHub, Settings > Secrets and variables > Actions, paste their contents as `GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICE_INFO_PLIST`. Also save the Android test key as `ANDROID_TEST_KEY` (a base64 debug keystore; its SHA-1 goes in step 5). It is only for test builds; the store version uses a different key. On a computer, put the Firebase files in `mobile/config/`, which git ignores.
7. **Publish the rules**: paste `firestore.rules` into Firestore Database > Rules and press Publish, or run `npx firebase deploy --only firestore:rules --project <project id>`. Do this before anyone signs in.

8. **The website**: in Firebase, add a third app of type Web and paste its settings into `firebase-config.js`. Set `apple` there to `true` once step 4 is done. These settings are meant to be public; the rules are what protect the data. Under Authentication > Settings > Authorized domains, add the website's address (`weekling.co` and `www.weekling.co`). In Google Cloud > Credentials, limit the web key to that address and to the project's `firebaseapp.com` address.

## On a computer

Needs Node 24, plus Xcode (iPhone) or Android Studio (Android).

```
npm ci
npm run sync          # rebuild both apps from ../index.html
npx cap open ios      # or: npx cap open android
npm run web           # rebuild the website's sign-in after changing src/
npm test              # joining weeks
npm run test:rules    # who can read and write what (needs Java 25)
npm run test:site     # the website with accounts, together with a phone
npm run test:app      # sign-in, offline, sharing between phones, deletion (needs Playwright)
```

The tests use local stand-ins for Firebase and made-up people. `.github/workflows/mobile.yml` runs them on every push, builds both apps, and opens each on a simulated phone.

Sign-in is required. Only Google is offered until `apple: true` is set in `firebase-config.js`, for the website and the apps. Apple requires its own sign-in, or an equivalent, in any App Store app that offers Google's.
