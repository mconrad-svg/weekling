/* Accounts around Weekling, for the phone apps and the website. The planner asks `window.claude` for a place to save,
   and this file answers with the signed-in person's account, or with this device's own storage. */
import { Preferences } from '@capacitor/preferences';
import * as auth from './auth.js';
import { cloudDb, moveIn, eraseCloud, forgetCloud } from './cloud.js';
import { WEB, HERE, ON, downloads, backButton, deviceDb, readDevice, clearDevice } from './platform.js';

const ACCOUNTS = __ACCOUNTS__, PRIVACY = 'https://mconrad-svg.github.io/weekling/privacy.html';
const pref = { get: async key => (await Preferences.get({ key })).value, set: (key, value) => Preferences.set({ key, value }), drop: key => Preferences.remove({ key }) };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let started = false, user = null, cloud = null, box, leaving = false;

/* ---------- dialogs ---------- */
const APPLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.05 12.54c-.03-2.7 2.2-4 2.3-4.06-1.26-1.83-3.2-2.08-3.9-2.11-1.65-.17-3.23.97-4.07.97-.84 0-2.13-.95-3.5-.92-1.8.03-3.47 1.05-4.4 2.66-1.88 3.25-.48 8.06 1.34 10.7.9 1.29 1.96 2.74 3.35 2.69 1.35-.06 1.86-.87 3.49-.87 1.62 0 2.08.87 3.5.84 1.45-.02 2.37-1.31 3.25-2.61 1.03-1.5 1.45-2.95 1.47-3.02-.03-.01-2.81-1.08-2.83-4.27zM14.37 4.6c.74-.9 1.24-2.14 1.1-3.38-1.06.04-2.36.71-3.12 1.6-.68.79-1.28 2.06-1.12 3.27 1.19.09 2.4-.6 3.14-1.49z"/></svg>';
const GOOGLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.87c2.26-2.09 3.56-5.17 3.56-8.87z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.87-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42A11.97 11.97 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"/></svg>';
const buttons = `${WEB && !window.WEEKLING_FIREBASE.apple ? '' : `<button class="si apple" data-si="apple">${APPLE}<span>Continue with Apple</span></button>`}<button class="si google" data-si="google">${GOOGLE}<span>Continue with Google</span></button>`;
const legal = `<p class="fine">Your weeks are private to your account. <a href="${PRIVACY}" target="_blank" rel="noopener">Privacy policy</a></p>`;
function open(html, locked) { box.dataset.locked = locked ? '1' : ''; box.innerHTML = html; if (!box.open) box.showModal(); }
const say = t => { const e = box.querySelector('.say'); if (e) e.textContent = t; };
/* shows some choices and waits for one; closing the dialog answers null */
const ask = (html, locked) => new Promise(done => { open(html + '<p class="say" role="status"></p>', locked);
  const end = v => { box.removeEventListener('click', tap); box.removeEventListener('close', shut); done(v); }, shut = () => end(null);
  const tap = e => { const b = e.target.closest('[data-v]'); if (b) end(b.dataset.v); };
  box.addEventListener('click', tap); box.addEventListener('close', shut); });
const stopped = e => /cancel|closed-by-user/i.test(`${e?.code} ${e?.message}`);
const reason = e => /popup-blocked/.test(e?.code) ? 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.' : /different-credential/.test(e?.code) ? 'You already have an account with this email address. Use the other sign-in button.' : /network|offline|unavailable|internet/i.test(`${e?.code} ${e?.message}`) ? 'You seem to be offline. Check your connection and try again.' : 'That didn\'t work. Please try again in a moment.';

/* ---------- signing in ---------- */
async function signIn(which) {
  leaving = true;
  box.querySelectorAll('button').forEach(b => { b.disabled = true; }); say('Opening sign-in…');
  try {
    const r = await auth.signIn(which); if (!r.user) throw new Error('no user');
    const here = await readDevice(), n = Object.values(here).filter(w => w.started).length;
    if (n) { const v = await ask(`<h2>Bring your weeks along?</h2><p>${HERE[0].toUpperCase() + HERE.slice(1)} has ${n === 1 ? 'a week' : n + ' weeks'} saved without an account. Add ${n === 1 ? 'it' : 'them'} to ${esc(r.user.email || 'your account')}?</p><div class="row"><button class="b" data-v="yes">Add to my account</button><button class="g" data-v="no">Leave ${ON}</button></div>`, true); if (v === 'yes') await pref.set('moving', r.user.uid); }
    await pref.drop('mode'); location.reload(); return true;
  } catch (e) { leaving = false; box.querySelectorAll('button').forEach(b => { b.disabled = false; }); say(stopped(e) ? '' : reason(e)); return false; }
}
function welcome() {
  return new Promise(done => {
    open(`<div class="door">${document.querySelector('h1').innerHTML}<h2>Plan your life, not your job.</h2>${buttons}<button class="g" data-guest>Continue without an account</button><p class="fine">Without an account, your weeks stay on this phone only. You can sign in later and bring them along.</p>${legal}<p class="say" role="status"></p></div>`, true);
    box.classList.add('full');
    box.addEventListener('click', async function tap(e) { if (!e.target.closest('[data-guest]')) return; box.removeEventListener('click', tap); await pref.set('mode', 'phone'); box.classList.remove('full'); box.close(); done(); });
  });
}
/* the account's copy on this device goes too; if another tab still holds it, the next start clears it */
const forget = async () => { if (await forgetCloud()) await pref.drop('forget'); };
async function leave() { leaving = true; await cloud?.close(); await pref.set('forget', '1'); await auth.signOut(); await forget(); await pref.drop('mode'); location.reload(); }
async function deleteAccount() {
  const which = user.providerData?.some(p => p.providerId === 'apple.com') ? 'apple' : 'google';
  if (await ask(`<h2>Delete your account?</h2><p>This permanently deletes your account and every week, note, habit and list in it, on all your devices. It can't be undone.</p><p>You'll be asked to sign in once more to confirm it's you.</p><div class="row"><button class="b danger" data-v="yes">Delete everything</button><button class="g" data-v="">Keep my account</button></div>`) !== 'yes') { box.close(); return; }
  box.querySelectorAll('button').forEach(b => { b.disabled = true; });
  let gone = false; leaving = true;
  try {
    const r = await auth.signIn(which);
    if (r.user?.uid !== user.uid) { await cloud.close(); await pref.set('forget', '1'); await auth.signOut(); await forget(); await ask('<h2>That was a different account</h2><p>Nothing was deleted. To be safe, you\'ve been signed out. Sign in to the account you want to delete and try again.</p><button class="b" data-v="ok">OK</button>', true); return location.reload(); }
    say('Deleting…'); await cloud.close(); await eraseCloud(user.uid); gone = true;
    const c = r.credential || {}, token = which === 'apple' && (c.authorizationCode || c.accessToken);
    if (token) await auth.revoke(token).catch(() => {});
    await pref.set('forget', '1'); await auth.deleteUser(); await forget(); await pref.drop('mode');
    await ask(`<h2>Your account is deleted</h2><p>Your weeks are gone from our database and ${HERE}.</p><button class="b" data-v="ok">OK</button>`, true); location.reload();
  } catch (e) {
    if (stopped(e)) { leaving = false; return box.close(); }
    await ask(`<h2>Not finished</h2><p>${gone ? 'Your weeks were deleted, but your sign-in wasn\'t. Please try again to finish.' : 'Nothing was deleted. ' + reason(e)}</p><button class="b" data-v="ok">OK</button>`, true); location.reload();
  }
}
function account() {
  if (!user) return open(`<h2>Your account</h2><p>You're using Weekling without an account, so your weeks are ${ON} only. Sign in to keep them safe and use them on your other devices.</p>${buttons}${legal}<p class="say" role="status"></p><button class="g" data-close>Not now</button>`);
  const how = user.providerData?.some(p => p.providerId === 'apple.com') ? 'Apple' : 'Google';
  open(`<h2>Your account</h2><p>Signed in with ${how}${user.email ? `<br><b>${esc(user.email)}</b>` : ''}</p><p class="soft">${navigator.onLine === false ? `You're offline. Changes are kept ${ON} and sent when you're back.` : cloud.waiting() ? 'Sending your latest changes…' : 'Your weeks are saved to your account.'}</p><div class="row"><button class="b" data-close>Done</button><button class="g" data-out>Sign out</button></div>${legal}<button class="lnk quiet" data-del>Delete my account</button>`);
}
async function clicked(e) {
  const t = e.target, si = t.closest('[data-si]');
  if (si) return void signIn(si.dataset.si);
  if (t.closest('[data-close]')) return box.close();
  if (t.closest('[data-del]')) return deleteAccount();
  if (t.closest('[data-out]')) {
    if (cloud.waiting() && await ask(`<h2>Some changes haven't been sent</h2><p>Your latest changes are still only ${ON}. If you sign out now, they'll be lost.</p><div class="row"><button class="b" data-v="">Stay signed in</button><button class="g" data-v="yes">Sign out anyway</button></div>`) !== 'yes') return box.close();
    try { await leave(); } catch { say('That didn\'t work. Please try again.'); }
  }
}
/* ---------- opening ---------- */
const page = new Promise(r => { if (document.readyState !== 'loading') r(); else document.addEventListener('DOMContentLoaded', r); });
const trouble = () => { const n = document.getElementById('unsent'); if (n) n.hidden = false; };
async function boot() {
  await page;
  box = document.createElement('dialog'); box.id = 'acct'; document.body.append(box);
  box.addEventListener('click', clicked); box.addEventListener('cancel', e => { if (box.dataset.locked) e.preventDefault(); });
  if (ACCOUNTS) {
    await auth.start();
    const b = document.createElement('button'); b.id = 'me'; b.className = 'lnk'; b.textContent = 'Account'; if (WEB) auth.onChange(uid => { if (started && !leaving && uid !== (user?.uid || null)) location.reload(); }); b.onclick = account; document.getElementById('nav').before(b);
    const n = document.createElement('p'); n.id = 'unsent'; n.hidden = true; n.setAttribute('role', 'alert'); n.textContent = 'A change could not be saved to your account. Copy anything new, then close and reopen Weekling.'; document.querySelector('main').prepend(n);
    user = await auth.current(); if (await pref.get('forget')) await forget();
    if (WEB && !user) b.textContent = 'Sign in'; started = true;
    if (!WEB && !user && (await pref.get('mode')) !== 'phone') await welcome();
  }
  backButton();
  if (!user) return { db: await deviceDb(), user: { id: async () => (WEB ? null : 'phone') }, downloads };
  if ((await pref.get('moving')) === user.uid) {
    try { await moveIn(user.uid, await readDevice()); await clearDevice(); await pref.drop('moving'); }
    catch { await page; const n = document.getElementById('unsent'); n.textContent = `Your weeks from ${HERE} haven't been added to your account yet. They're safe, and Weekling will try again next time you open it.`; n.hidden = false; }
  }
  cloud = cloudDb(user.uid, { onTrouble: trouble });
  return { db: cloud.db, user: { id: async () => user.uid }, downloads };
}
const ready = boot().catch(e => { console.error('Weekling could not start:', e?.message || e); return { db: { collection: () => ({ onSnapshot: (_, fail) => setTimeout(() => fail(e), 0), doc: () => ({ set: async () => {}, update: async () => {} }) }) }, user: { id: async () => 'none' } }; });
window.claude = { use: async name => (await ready)[name] || null };
