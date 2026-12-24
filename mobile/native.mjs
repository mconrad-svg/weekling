/* Puts the Firebase files into both projects. Without the real ones, stand-ins let the app open with accounts turned off. */
import { readFileSync as read, writeFileSync as write, existsSync, copyFileSync } from 'node:fs';
const at = p => new URL(p, import.meta.url), real = ['google-services.json', 'GoogleService-Info.plist'].every(f => existsSync(at('config/' + f))), from = f => at((real ? 'config/' : 'config/sample/') + f);
copyFileSync(from('google-services.json'), at('android/app/google-services.json'));
copyFileSync(from('GoogleService-Info.plist'), at('ios/App/App/GoogleService-Info.plist'));
const google = read(from('GoogleService-Info.plist'), 'utf8'), scheme = google.match(/REVERSED_CLIENT_ID<\/key>\s*<string>([^<]+)/)?.[1];
if (!scheme) throw new Error('GoogleService-Info.plist has no REVERSED_CLIENT_ID. Turn on Google sign-in in Firebase, then download the file again.');
for (const f of ['google-services.json', 'GoogleService-Info.plist']) if (!read(from(f), 'utf8').includes('app.weekling.planner')) throw new Error(f + ' is for a different app id than app.weekling.planner.');
const info = at('ios/App/App/Info.plist'), text = read(info, 'utf8'), next = text.replace(/com\.googleusercontent\.apps\.[^<]+/, scheme);
if (!text.includes('com.googleusercontent.apps.')) throw new Error('Info.plist lost its sign-in address.');
write(info, next);
console.log(real ? 'Firebase files added.' : 'Using stand-ins: accounts are off in this build.');
