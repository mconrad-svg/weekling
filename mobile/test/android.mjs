/* Opens the installed Android app, starts a week, closes the app completely and checks the week is still there. */
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { _android } = createRequire(import.meta.url)('playwright'), id = 'app.weekling.planner';
/* the link to the simulated phone can drop for a moment, above all when its clock jumps; reconnect and ask again before giving up */
const sh = (c, left = 4) => { try { return execSync('adb shell ' + c, { maxBuffer: 1 << 28, timeout: 60000 }).toString(); } catch (e) { if (!left) throw e; console.log('asking the phone again:', c.slice(0, 40), String(e.stderr || e.message).trim().slice(0, 120)); execSync('sleep 3; timeout 60 adb wait-for-device'); return sh(c, left - 1); } };
const [d] = await _android.devices(); d.setDefaultTimeout(90000);
const open = async () => { sh(`am start -W -n ${id}/.MainActivity`); const p = await (await d.webView({ pkg: id })).page(); p.setDefaultTimeout(60000); return p; };
let p = await open(); 
if (process.argv.includes('--accounts')) { // the real app: it opens at the sign-in screen, with no way past it
  await p.waitForSelector('.door'); await p.waitForTimeout(1500); await d.screenshot({ path: 'shots/android-4-sign-in.png' }); const n = await p.locator('.door button').count(), g = await p.locator('.door .google').count(); console.log('sign-in screen:', g, 'Google button,', n, 'buttons in all'); await d.close(); process.exit(g === 1 ? 0 : 1);
}
await p.waitForSelector('#tour[open]'); await p.waitForTimeout(1500); await d.screenshot({ path: 'shots/android-1-first-open.png' });
await p.evaluate(() => document.querySelector('[data-a=tskip]').click()); await p.evaluate(() => document.querySelector('.hello [data-a=start]').click()); await p.evaluate(() => document.querySelector('#nav a[href="#week"]').click());
await p.waitForSelector('#aim'); await p.fill('#aim', 'kept on this phone'); await p.waitForTimeout(2500); await d.screenshot({ path: 'shots/android-2-week.png' });
// a real reminder: put something on today, turn reminders on for two minutes from now, close the app and wait for it to appear
sh(`pm grant ${id} android.permission.POST_NOTIFICATIONS`); const soon = new Date(Date.parse(sh("date +%Y-%m-%dT%H:%M:00").trim()) + 120000), hm = [soon.getHours(), soon.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
await p.fill('#add-p1', 'Water the plants'); await p.press('#add-p1', 'Enter'); await p.locator('.nest .it .t').first().click(); await p.waitForSelector('#fd'); await p.selectOption('#fd', String((new Date().getDay() + 6) % 7)); await p.evaluate(() => document.querySelector('#itf .b').click());
await p.waitForSelector('[data-rem=on]'); await p.waitForTimeout(500); await d.screenshot({ path: 'shots/android-2b-reminder-question.png' }); await p.evaluate(() => window.weeklingReminders()); await p.fill('[name=morningAt]', hm); await p.evaluate(() => document.querySelector('#rem .b').click()); await p.waitForTimeout(2500); sh('input keyevent KEYCODE_HOME');
const queued = sh('dumpsys alarm').split('\n').filter(l => l.includes(id) && /RTC_WAKEUP|tag=/.test(l)); console.log('alarms Android holds for Weekling:', queued.length, queued[0]?.trim());
// Android may deliver these up to an hour late to save battery, so move the clock past that instead of waiting
const was = Number(sh('date +%s')); sh('settings put global auto_time 0'); sh(`date @${was + 70 * 60}`); sh('am broadcast -a android.intent.action.TIME_SET > /dev/null');
let note = ''; for (let i = 0; i < 25 && !note; i++) { await new Promise(r => setTimeout(r, 4000)); if (sh('dumpsys notification --noredact').includes('Water the plants')) note = 'arrived'; } console.log('reminder set for', hm, note || 'DID NOT ARRIVE'); if (!note) console.log(sh('logcat -d').split('\n').filter(l => /LocalNotif|Reminders:|Notification.*weekling/i.test(l)).slice(-25).join('\n'));
if (note) { sh('cmd statusbar expand-notifications'); await new Promise(r => setTimeout(r, 2000)); await d.screenshot({ path: 'shots/android-2c-reminder.png' }); sh('cmd statusbar collapse'); }
sh(`date @${Number(sh('date +%s')) - 70 * 60}`);
sh(`am force-stop ${id}`); await new Promise(r => setTimeout(r, 1500)); p = await open(); await p.waitForSelector('#aim'); const v = await p.inputValue('#aim'); await p.waitForTimeout(1500); const last = await d.screenshot({ path: 'shots/android-3-reopened.png' });
const strip = await p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [[i.width >> 1, 8], [8, i.height - 8]].map(([a, b]) => [...x.getImageData(a, b, 1, 1).data.slice(0, 3)].join()); }, 'data:image/png;base64,' + last.toString('base64'));
const dark = strip.every(c => c.split(',').every(n => +n < 100)); console.log('strips behind the clock and gesture bar:', strip, dark ? 'match' : 'TOO LIGHT');
console.log('after closing and reopening:', v); await d.close(); process.exit(v === 'kept on this phone' && dark && note ? 0 : 1);
