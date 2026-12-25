/* Drives the phone app's screens in a browser, against local sign-in and database emulators. Made-up people only. */
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire((process.env.NODE_PATH || '/opt/node22/lib/node_modules').split(':')[0] + '/x.js')('playwright'); }
const { chromium, devices } = pw, www = new URL('../www/', import.meta.url), shots = process.env.SHOTS;
const server = createServer(async (q, r) => { const f = q.url.split('?')[0].slice(1) || 'index.html'; try { const b = await readFile(new URL(f, www)); r.writeHead(200, { 'content-type': { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' }[f.split('.').pop()] || 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(8130);
const URL0 = 'http://127.0.0.1:8130/', b = await chromium.launch(), errs = []; let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
const phone = async who => { const c = await b.newContext(devices['iPhone 13']), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/could not start/i.test(m.text()) || /Content Security/.test(m.text()) && !/google\.com/.test(m.text())) errs.push(m.text()); }); await p.addInitScript(w => { window.PERSON = w; localStorage.setItem('weekling-tour', '1'); }, who); await p.goto(URL0); return p; };
const shot = (p, n) => shots && p.screenshot({ path: `${shots}/${n}.png` });
const signIn = async (p, how = 'google') => { await p.waitForSelector('.door'); await p.tap(`[data-si=${how}]`); await p.waitForSelector('#acct:not([open])', { state: 'attached' }); };
const begin = async p => { await p.tap('.hello [data-a=start]'); await p.tap('#nav a[href="#week"]'); await p.waitForSelector('#aim'); };
const dbCount = async uid => { const r = await fetch(`http://127.0.0.1:8085/v1/projects/demo-weekling/databases/(default)/documents/users/${uid}/weeks`, { headers: { Authorization: 'Bearer owner' } }); return (await r.json()).documents?.length || 0; };
const users = async () => (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-weekling/accounts:query', { method: 'POST', headers: { Authorization: 'Bearer owner', 'content-type': 'application/json' }, body: '{}' })).json()).userInfo || [];
const uidOf = async mail => (await users()).find(u => u.email === mail)?.localId;

async function sync() {
  const p = await phone('ada'); await p.waitForSelector('.door'); await shot(p, 'm1'); ok('asks how to sign in first', await p.locator('.door .si').count() === 2 && await p.locator('.door button').count() === 2); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok('no way around signing in', await p.locator('#acct[open] .door').count() === 1 && await p.locator('.hello, #aim').count() === 0);
  await p.evaluate(() => { window.CANCEL = 1; }); await p.tap('[data-si=apple]'); await p.waitForTimeout(200); ok('cancelling stays put, quietly', await p.locator('.door').count() === 1 && (await p.innerText('.say')) === ''); await p.evaluate(() => { window.CANCEL = 0; });
  await signIn(p); await begin(p); await p.fill('#aim', 'sail'); await p.waitForTimeout(1200); await p.reload(); await p.waitForSelector('#aim'); ok('stays signed in, week kept', await p.inputValue('#aim') === 'sail');
  const q = await phone('ada'); await signIn(q); await q.waitForSelector('#aim'); ok('second phone has the week', await q.inputValue('#aim') === 'sail');
  await q.fill('#aim', 'sail twice'); await q.locator('#nav a').first().focus(); await p.waitForFunction(() => document.getElementById('aim')?.value === 'sail twice'); ok('change reaches the first phone', true);
  await p.context().setOffline(true); await p.evaluate(() => 0); await p.fill('#aim', 'offline edit'); await p.waitForTimeout(1100); await p.fill('#add-p1', 'offline card'); await p.press('#add-p1', 'Enter'); await p.waitForTimeout(1500);
  await p.tap('#me'); ok('says offline', /offline/i.test(await p.innerText('#acct'))); await p.tap('[data-out]'); ok('warns before losing unsent changes', /haven't been sent/.test(await p.innerText('#acct'))); await p.tap('[data-v=""]');
  ok('stays signed in after the warning', await p.inputValue('#aim') === 'offline edit'); await p.context().setOffline(false);
  await q.waitForFunction(() => document.getElementById('aim')?.value === 'offline edit' && document.body.innerText.includes('offline card'), null, { timeout: 20000 }); ok('offline work arrives on the other phone', true);
  const z = await phone('bob'); await signIn(z); await z.waitForSelector('.hello, #aim'); ok('another person sees none of it', await z.locator('.hello').count() === 1 && !(await z.innerText('body')).includes('offline'));
  await p.waitForTimeout(500); await p.tap('#me'); await shot(p, 'm3'); await p.tap('[data-out]'); await p.waitForSelector('.door'); ok('signing out returns to the door', true);
  await p.evaluate(() => { window.PERSON = 'bob'; }); await p.tap('[data-si=google]'); await p.waitForSelector('.hello'); ok('next person on this phone sees nothing of the last', !(await p.innerText('body')).includes('offline'));
}
async function guest() {
  const p = await phone('cy'); await p.waitForSelector('.door'); // weeks left on the phone by a build without accounts
  await p.evaluate(() => { const d = new Date(), day = (d.getDay() + 6) % 7, m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day), k = [m.getFullYear(), m.getMonth() + 1, m.getDate()].map(n => String(n).padStart(2, '0')).join('-'); localStorage.setItem('CapacitorStorage.weeks', JSON.stringify({ [k]: { v: 2, started: true, brought: true, aim: 'guest aim' } })); });
  await p.tap('[data-si=apple]'); await p.waitForSelector('[data-v=yes]'); await shot(p, 'm5'); await p.tap('[data-v=yes]'); await p.waitForSelector('#acct:not([open])', { state: 'attached' }); await p.waitForSelector('#aim'); ok('week on the phone moved into account', await p.inputValue('#aim') === 'guest aim');
  await p.waitForTimeout(600); const uid = await uidOf('cy@example.com'); ok('it is in the database', await dbCount(uid) >= 1); await p.tap('#me'); ok('shows Apple sign-in', /with Apple/.test(await p.innerText('#acct')));
  await p.tap('[data-del]'); await shot(p, 'm6'); await p.tap('[data-v=""]'); ok('can change your mind', await dbCount(uid) >= 1);
  await p.tap('#me'); await p.tap('[data-del]'); await p.evaluate(() => { window.PERSON = 'dee'; }); await p.tap('[data-v=yes]'); await p.waitForSelector('text=different account'); ok('confirming as someone else deletes nothing', await dbCount(uid) >= 1 && !!(await uidOf('cy@example.com'))); await p.tap('[data-v=ok]');
  await signIn(p, 'apple'); await p.waitForSelector('#aim'); await p.tap('#me'); await p.tap('[data-del]'); await p.tap('[data-v=yes]'); await p.waitForSelector('text=account is deleted'); ok('delete removes weeks, sign-in and Apple link', await dbCount(uid) === 0 && !(await uidOf('cy@example.com')) && await p.evaluate(() => window.REVOKED?.length === 1));
  await p.tap('[data-v=ok]'); await p.waitForSelector('.door'); ok('back at the door', true);
}
async function remindFirst() {
  const p = await phone('ira'); await signIn(p); await begin(p); await p.fill('#add-p1', 'Buy limes'); await p.press('#add-p1', 'Enter'); await p.tap('.nest .it .t'); await p.selectOption('#fd', String((new Date().getDay() + 6) % 7)); await p.tap('#itf .b'); await p.waitForSelector('[data-rem=no]'); await p.tap('[data-rem=no]');
  await p.tap('#me'); await p.tap('[data-rems]'); ok('after "No thanks" the boxes start off', !(await p.isChecked('[name=morning]'))); await p.fill('[name=morningAt]', '23:58'); await p.locator('[name=morningAt]').blur(); ok('choosing a time ticks its box', await p.isChecked('[name=morning]') && !(await p.isChecked('[name=evening]')) && !(await p.isChecked('[name=weekend]')));
  await p.tap('#rem .b'); await p.waitForFunction(() => window.NOTES.length); ok('and sets that reminder only', await p.evaluate(() => window.NOTES.every(n => n.id < 200) && JSON.stringify(window.NOTES).includes('Buy limes')));
  const q = await phone('jo'); await signIn(q); await begin(q); await q.tap('#me'); await q.tap('[data-rems]'); ok('opened for the first time, all are ticked', (await q.locator('#rem [type=checkbox]:checked').count()) === 5); await q.tap('#rem .b'); await q.waitForFunction(() => window.NOTES.some(n => n.id >= 200)); ok('so Save turns them on', true);
}
async function remind() {
  const p = await phone('rae'); await signIn(p); await begin(p); await p.waitForTimeout(1500); ok('no reminder question on an empty week', await p.locator('[data-rem]').count() === 0);
  const addToday = async t => { await p.fill('#add-p1', t); await p.press('#add-p1', 'Enter'); await p.locator(`.nest .it:has-text("${t}") .t`).tap(); };
  const pick = async () => { await p.selectOption('#fd', String((new Date().getDay() + 6) % 7)); await p.tap('#itf .b'); };
  await addToday('Water plants'); await pick(); await p.waitForSelector('[data-rem=on]'); await shot(p, 'r1'); await p.tap('[data-rem=on]'); await p.waitForFunction(() => window.NOTES.length > 0); ok('turning on sets reminders', true);
  const all = () => p.evaluate(() => JSON.stringify(window.NOTES)); ok('they are kept', (await all()).includes('Plan your next week'));
  await p.tap('#me'); await p.tap('[data-rems]'); await shot(p, 'r2'); await p.fill('[name=morningAt]', '23:57'); await p.fill('[name=eveningAt]', '23:59'); await p.selectOption('[name=weekendDay]', '5'); await p.tap('#rem .b'); await p.waitForFunction(() => JSON.stringify(window.NOTES).includes('Water plants')); ok('sent for the morning it was planned for, not the evening', await p.evaluate(() => window.NOTES.filter(n => n.id < 200).map(n => [n.title, new Date(n.at).getMinutes()]).join() === 'This morning: Water plants,57')); ok('weekend moved to Saturday', (await p.evaluate(() => window.NOTES.filter(n => n.id >= 200).every(n => new Date(n.at).getDay() === 6))));
  await p.locator('.day .it:has-text("Water plants") .k').first().tap(); await p.waitForFunction(() => !JSON.stringify(window.NOTES).includes('Water plants')); ok('ticking off the last one cancels today\'s reminder', await p.evaluate(() => !window.NOTES.some(n => n.id < 200)));
  const next = await p.evaluate(() => window.NOTES.find(n => n.id >= 200).week); await p.evaluate(k => window.TAP(k), next); await p.waitForSelector('main [data-a=start]'); ok('tapping the weekend nudge opens the next week', true);
  await p.tap('main [data-a=start]'); await p.waitForFunction(k => !window.NOTES.some(n => n.id >= 200 && n.week === k), next); ok('no nudge once the week is started', true);
  await p.reload(); await p.waitForSelector('#aim, [data-a=start]'); await p.waitForTimeout(1500); ok('not asked again', await p.locator('[data-rem]').count() === 0);
  await p.waitForTimeout(800); await p.tap('#me'); await p.tap('[data-out]'); await p.waitForSelector('.door'); ok('signing out removes them', (await p.evaluate(() => window.NOTES.length)) === 0);
}
for (const u of ['http://127.0.0.1:8085/emulator/v1/projects/demo-weekling/databases/(default)/documents', 'http://127.0.0.1:9099/emulator/v1/projects/demo-weekling/accounts']) await fetch(u, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } }); // start clean
await Promise.all([sync, guest, remind, remindFirst].map(f => f().catch(e => { bad++; console.log('FAIL', f.name, e.message.slice(0, 500)); })));
if (errs.length) bad++; console.log('errors', errs); await b.close(); server.close(); process.exit(bad ? 1 : 0);
