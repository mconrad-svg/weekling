# Weekling for iPhone and Android

The apps show the same `index.html` as the website. `src/` adds sign-in, private storage and offline use around it.

| | Where weeks are kept |
|---|---|
| No account | On that phone only |
| Google or Apple sign-in | Firebase, under that person's id, with a copy on the phone for offline use |

`firestore.rules` is what keeps people's weeks apart: an account can reach only its own, and only in the expected shape.

## Turning on accounts

Until the two Firebase files exist, builds work but hide sign-in.

1. **Firebase** (console.firebase.google.com): create a project. Build > Firestore Database > create it in production mode; choose the location carefully, it can't be changed.
2. **Add two apps** to the project, one iOS and one Android, both with the id `app.weekling.planner`. The id is permanent once the app is in a store.
3. **Authentication > Sign-in method**: turn on Google and Apple. Add a support email when asked.
4. **Apple** (developer.apple.com, paid membership): register the app id `app.weekling.planner` with *Sign in with Apple*. For Apple sign-in on Android, also create a Services ID and a key, and enter them in Firebase's Apple settings with the return address Firebase shows.
5. **Android fingerprints**: in Firebase's Android app settings, add the SHA-1 and SHA-256 of the key used to sign the app. For the store version these are in Play Console under app signing. Google sign-in fails on Android without them.
6. **Download the files again** after steps 3 and 5: `google-services.json` and `GoogleService-Info.plist`. In GitHub, Settings > Secrets and variables > Actions, paste their contents as `GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICE_INFO_PLIST`. On a computer, put them in `mobile/config/`, which git ignores.
7. **Publish the rules**: paste `firestore.rules` into Firestore Database > Rules and press Publish, or run `npx firebase deploy --only firestore:rules --project <project id>`. Do this before anyone signs in.

## On a computer

Needs Node 24, plus Xcode (iPhone) or Android Studio (Android).

```
npm ci
npm run sync          # rebuild both apps from ../index.html
npx cap open ios      # or: npx cap open android
npm test              # joining weeks
npm run test:rules    # who can read and write what (needs Java 25)
npm run test:app      # sign-in, offline, sharing between phones, deletion (needs Playwright)
```

The tests use local stand-ins for Firebase and made-up people. `.github/workflows/mobile.yml` runs them on every push, builds both apps, and opens each on a simulated phone.
