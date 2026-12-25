/* The website with accounts, against the local emulators: browser weeks, a phone and a computer on one account, two tabs, a shared computer.
   `--popup` instead checks the real sign-in window (needs open internet access, so it runs on GitHub). */
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { existsSync } from 'node:fs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire((process.env.NODE_PATH || '/opt/node22/lib/node_modules').split(':')[0] + '/x.js')('playwright'); }
const { chromium, devices } = pw, dir = p => new URL(p, import.meta.url), shots = process.env.SHOTS, popup = process.argv.includes('--popup'), type = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const serve = (port, find) => createServer(async (q, r) => { const f = q.url.split('?')[0].slice(1) || 'index.html'; try { const b = await find(f); r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(port);
const CONFIG = "window.WEEKLING_FIREBASE={apiKey:'fake',projectId:'demo-weekling',appId:'x',authDomain:'localhost',emulator:true,apple:true}";
serve(8131, f => f === 'firebase-config.js' ? CONFIG : readFile(existsSync(dir('../www-site/' + f)) ? dir('../www-site/' + f) : dir('../../' + f)));
serve(8132, f => f === 'firebase-config.js' ? 'window.WEEKLING_FIREBASE=null' : readFile(dir('../../' + f))); serve(8133, f => readFile(dir('../www/' + f)));
const SITE = 'http://localhost:8131/', b = await chromium.launch(), errs = []; let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
const watch = p => { p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); return p; };
const fresh = async (who, o = { viewport: { width: 1240, height: 860 } }) => { const c = await b.newContext(o); await c.addInitScript(w => { window.PERSON ||= w; localStorage.setItem('weekling-tour', '1'); }, who); return c; };
const go = async (c, url = SITE) => { const p = watch(await c.newPage()); await p.goto(url); await p.waitForSelector('.hello, #aim, .door'); return p; };
const aim = p => p.inputValue('#aim'), begin = async p => { await p.click('.hello [data-a=start]'); await p.click('#nav a[href="#week"]'); await p.waitForSelector('#aim'); };
const signed = p => p.waitForFunction(() => !document.querySelector('.door') && document.getElementById('me') && document.querySelector('.hello, #aim'));
const cached = p => p.evaluate(async () => { let n = 0; for (const d of await indexedDB.databases()) if (/firestore/.test(d.name)) { const db = await new Promise((r, j) => { const q = indexedDB.open(d.name); q.onsuccess = () => r(q.result); q.onerror = j; }); if (db.objectStoreNames.contains('remoteDocumentsV14')) n += await new Promise(r => { db.transaction('remoteDocumentsV14').objectStore('remoteDocumentsV14').count().onsuccess = e => r(e.target.result); }); db.close(); } return n; });
const users = async () => (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-weekling/accounts:query', { method: 'POST', headers: { Authorization: 'Bearer owner', 'content-type': 'application/json' }, body: '{}' })).json()).userInfo || [];

async function off() { const p = await go(await fresh('x'), 'http://localhost:8132/'); ok('no Firebase settings: website as before', await p.locator('#me').count() === 0 && !(await p.evaluate(() => window.claude))); }
async function counting() {
  const get = async path => { const r = await fetch('http://127.0.0.1:8085/v1/projects/demo-weekling/databases/(default)/documents/' + path, { headers: { Authorization: 'Bearer owner' } }); return r.ok ? (await r.json()).fields : null; };
  const until = async f => { for (let i = 0; i < 40; i++) { const v = await f(); if (v) return v; await new Promise(r => setTimeout(r, 250)); } };
  const add = async (p, t) => { await p.click('.day.now .add'); await p.fill('#ft', t); await p.click('#itf .b'); }, monday = d => { d.setDate(d.getDate() - (d.getDay() + 6) % 7); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const now = monday(new Date()), past = new Date(); past.setDate(past.getDate() - 21); const began = monday(past), at = async () => Object.fromEntries(Object.entries(await get('counts/' + began) || {}).map(([k, v]) => [k, +v.integerValue]));
  const c = await fresh('hal'); await c.addInitScript(k => { if (!localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('weekling:' + k, JSON.stringify({ v: 2, started: true, brought: true, aim: '', draft: '', sweep: [], items: [{ id: 'q', t: 'Secret plan', p: 1, e: 1, d: 2, s: 0, done: false }], habits: [], mood: [0,0,0,0,0,0,0], lists: [], days: ['','','','','','',''], wrap: { keep: '', hard: '', next: '' } })); } }, began);
  const p = await go(c); await p.click('[data-si=google]'); await p.click('[data-v=yes]'); await p.waitForSelector('main [data-a=start]'); await until(async () => (await at()).week_01); ok('an earlier week counts, by the week it began', (await at()).week_01 === 1 && !(await at()).week_02);
  await p.click('main [data-a=start]'); await p.click('#nav a[href="#week"]'); await p.waitForSelector('.day.now'); await add(p, 'Buy limes'); await until(async () => (await at()).week_02); ok('second week counts once planned', (await at()).week_02 === 1);
  await add(p, 'Call mum'); await p.waitForTimeout(3600); const q = await go(await fresh('hal', devices['iPhone 13']), 'http://localhost:8133/'); await q.tap('[data-si=google]'); await signed(q); await q.waitForTimeout(4200); await p.reload(); await signed(p); await p.waitForTimeout(3800);
  const d = await at(); ok('more cards, a second device and reopening add nothing', d.week_01 === 1 && d.week_02 === 1 && Object.keys(d).length === 2); ok('totals hold only numbers', !/limes|secret|hal/i.test(JSON.stringify(await get('counts/' + began))));
  const uid = (await users()).find(u => u.email?.startsWith('hal'))?.localId, before = await get(`users/${uid}/count/weeks`); await p.click('#me'); await p.click('[data-del]'); await p.click('[data-v=yes]'); await p.waitForSelector('text=account is deleted'); ok('deleting the account removes its marker, totals stay', !!before && !(await get(`users/${uid}/count/weeks`)) && (await at()).week_02 === 1);
}
async function feedback() {
  for (const [q, from] of [['', 'website'], ['?from=app', 'app']]) {
    const c = await fresh('x', q ? devices['iPhone 13'] : undefined), p = watch(await c.newPage()); await p.goto(SITE + 'support.html' + q); await p.fill('[name=text]', 'Nice <b>rings</b> ' + from); if (q) await p.fill('[name=reply]', 'pat'); if (shots) await p.screenshot({ path: `${shots}/help-${from}.png`, fullPage: true });
    await c.setOffline(true); await p.click('form button'); await p.waitForFunction(() => /didn't send/.test(document.getElementById('say').textContent)); ok('offline: message kept, ' + from, (await p.inputValue('[name=text]')).startsWith('Nice')); await c.setOffline(false);
    await p.click('form button'); await p.waitForFunction(() => /Thank you/.test(document.getElementById('say').textContent));
    const d = (await (await fetch('http://127.0.0.1:8085/v1/projects/demo-weekling/databases/(default)/documents/feedback', { headers: { Authorization: 'Bearer owner' } })).json()).documents.find(d => d.fields.from.stringValue === from);
    ok('feedback arrives, ' + from, d.fields.text.stringValue === 'Nice <b>rings</b> ' + from && Math.abs(Date.now() - Date.parse(d.fields.at.timestampValue)) < 6e4 && (d.fields.reply?.stringValue || '') === (q ? 'pat' : ''));
  }
}
async function footer() {
  for (const [name, o] of [['wide', { viewport: { width: 1240, height: 860 } }], ['narrow', devices['iPhone 13']]]) {
    const p = await go(await fresh('foot' + name, o)); await p.click('[data-si=google]'); await signed(p); await begin(p); if (shots) { await p.locator('#foot').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${shots}/foot-${name}.png` }); }
    const bad = []; for (const v of ['week', 'clear', 'notes', 'lists', 'year']) { if (!(await p.locator(`#nav a[href="#${v}"]`).count())) { bad.push('no ' + v); continue; } await p.click(`#nav a[href="#${v}"]`); await p.waitForTimeout(150); const m = await p.evaluate(() => { const f = document.getElementById('foot').getBoundingClientRect(), d = document.documentElement; return [Math.round(d.scrollHeight - f.bottom - scrollY), d.scrollWidth - d.clientWidth, Math.round(f.top - document.querySelector('main').getBoundingClientRect().bottom)]; }); if (m.some(n => Math.abs(n) > 1)) bad.push(v + m); if (shots) await p.screenshot({ path: `${shots}/foot-${name}-${v}.png`, fullPage: true }); }
    ok(`footer ends every page, ${name} ${bad.join(' ')}`, !bad.length && (await p.locator('#foot a').evaluateAll(L => L.map(a => a.href).join())) === 'https://weekling.co/support.html,https://weekling.co/privacy.html' && !(await p.innerText('#foot')).includes('@'));
  }
  const ph = await go(await fresh('footapp', devices['iPhone 13']), 'http://localhost:8133/'); ok('no footer in the phone app', await ph.locator('#foot').count() === 0);
}
async function noApple() { const c = await fresh('x'), p = watch(await c.newPage()); await p.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: CONFIG.replace('apple:true', 'apple:false') })); await p.goto(SITE); await p.waitForSelector('.door'); if (shots) await p.screenshot({ path: shots + '/s3.png' }); ok('no Apple button until Apple is set up', await p.locator('#acct .apple').count() === 0 && await p.locator('#acct .google').count() === 1); }
async function together() {
  const c = await fresh('ann'), p = await go(c); ok('website asks to sign in first', await p.locator('.door .si').count() === 2 && await p.locator('.door button').count() === 2);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok('no way around it', await p.locator('#acct[open] .door').count() === 1 && await p.locator('.hello, #aim').count() === 0);
  if (shots) await p.screenshot({ path: shots + '/s1.png' });
  await p.evaluate(() => { const d = new Date(), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7), k = [m.getFullYear(), m.getMonth() + 1, m.getDate()].map(n => String(n).padStart(2, '0')).join('-'); localStorage.setItem('weekling:' + k, JSON.stringify({ v: 2, started: true, brought: true, aim: 'from the browser' })); localStorage.setItem('weekling:2026-01-05', JSON.stringify({ started: true, focus: 'old one', tasks: [], blocks: [], habits: [] })); });
  await p.click('[data-si=google]'); await p.waitForSelector('[data-v=yes]'); await p.click('[data-v=yes]'); await signed(p); await p.waitForSelector('#aim');
  ok('browser weeks moved in, old format too', await aim(p) === 'from the browser' && await p.evaluate(() => !Object.keys(localStorage).some(k => /^weekling:\d/.test(k))));
  if (shots) await p.screenshot({ path: shots + '/s2.png' });
  const ph = await go(await fresh('ann', devices['iPhone 13']), 'http://localhost:8133/'); await ph.tap('[data-si=google]'); await ph.waitForSelector('#aim'); ok('phone app shows the website\'s week', await aim(ph) === 'from the browser');
  await ph.fill('#aim', 'from the phone'); await ph.waitForTimeout(100); await ph.locator('#nav a').first().focus(); await p.waitForFunction(() => document.getElementById('aim')?.value === 'from the phone'); ok('phone change reaches the website', true);
  await p.fill('#aim', 'from the computer'); await p.locator('#nav a').first().focus(); await ph.waitForFunction(() => document.getElementById('aim')?.value === 'from the computer'); ok('website change reaches the phone', true);
  const t = await go(c); await signed(t); await t.waitForSelector('#aim'); ok('second tab works', await aim(t) === 'from the computer'); await p.waitForTimeout(500); ok('week is held in this browser while signed in', await cached(p) > 0);
  await p.click('#me'); await p.click('[data-out]'); for (const x of [p, t]) await x.waitForSelector('.door'); ok('signing out signs out both tabs, week gone', !(await t.innerText('body')).includes('from the') && !(await p.innerText('body')).includes('from the'));
  await p.reload(); await p.waitForSelector('.door'); await p.waitForTimeout(500); ok('nothing left behind on a shared computer', await cached(p) === 0);
}
async function leaving() {
  const p = await go(await fresh('gus')); await p.evaluate(() => { window.CANCEL = 1; }); await p.click('[data-si=google]'); await p.waitForTimeout(200); ok('closing the sign-in window changes nothing', (await p.innerText('.say')) === '' && await p.locator('.door').count() === 1); await p.evaluate(() => { window.CANCEL = 0; });
  await p.click('[data-si=apple]'); await signed(p); await begin(p); await p.fill('#aim', 'temp'); await p.waitForTimeout(1200);
  await p.click('#me'); await p.click('[data-del]'); await p.click('[data-v=yes]'); await p.waitForSelector('text=account is deleted'); ok('account deleted from the website', !(await users()).some(u => u.email === 'gus@example.com')); await p.click('[data-v=ok]'); await p.waitForSelector('.door');
}
async function realWindow() {
  const p = await go(await fresh('x')); for (const which of ['google', 'apple']) {
    await p.waitForSelector('.door'); await p.waitForTimeout(2500); const [w] = await Promise.all([p.waitForEvent('popup', { timeout: 20000 }), p.click(`[data-si=${which}]`)]); await w.waitForLoadState(); await w.click('#add-account-button', { timeout: 20000 }); await w.click('#autogen-button'); await w.click('#sign-in');
    await signed(p); await p.click('#me'); ok(`${which} sign-in window works`, new RegExp('with ' + which, 'i').test(await p.innerText('#acct'))); await p.click('[data-out]');
  }
}
for (const u of ['http://127.0.0.1:8085/emulator/v1/projects/demo-weekling/databases/(default)/documents', 'http://127.0.0.1:9099/emulator/v1/projects/demo-weekling/accounts']) await fetch(u, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
await Promise.all((popup ? [realWindow] : [off, noApple, together, leaving, footer, feedback, counting]).map(f => f().catch(e => { bad++; console.log('FAIL', f.name, e.message.slice(0, 600)); })));
if (errs.length) bad++; console.log('errors', errs); await b.close(); process.exit(bad ? 1 : 0);
