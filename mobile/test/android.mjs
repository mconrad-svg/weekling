/* Opens the installed Android app, starts a week, closes the app completely and checks the week is still there. */
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { _android } = createRequire(import.meta.url)('playwright'), id = 'app.weekling.planner', sh = c => execSync('adb shell ' + c).toString();
const [d] = await _android.devices(); d.setDefaultTimeout(90000);
const open = async () => { sh(`am start -W -n ${id}/.MainActivity`); const p = await (await d.webView({ pkg: id })).page(); p.setDefaultTimeout(60000); return p; };
let p = await open(); 
if (process.argv.includes('--accounts')) { // the real app: it opens at the sign-in screen, with no way past it
  await p.waitForSelector('.door'); await p.waitForTimeout(1500); await d.screenshot({ path: 'shots/android-4-sign-in.png' }); const n = await p.locator('.door button').count(), g = await p.locator('.door .google').count(); console.log('sign-in screen:', g, 'Google button,', n, 'buttons in all'); await d.close(); process.exit(g === 1 ? 0 : 1);
}
await p.waitForSelector('#tour[open]'); await p.waitForTimeout(1500); await d.screenshot({ path: 'shots/android-1-first-open.png' });
await p.evaluate(() => document.querySelector('[data-a=tskip]').click()); await p.evaluate(() => document.querySelector('.hello [data-a=start]').click()); await p.evaluate(() => document.querySelector('#nav a[href="#week"]').click());
await p.waitForSelector('#aim'); await p.fill('#aim', 'kept on this phone'); await p.waitForTimeout(2500); await d.screenshot({ path: 'shots/android-2-week.png' });
sh(`am force-stop ${id}`); await new Promise(r => setTimeout(r, 1500)); p = await open(); await p.waitForSelector('#aim'); const v = await p.inputValue('#aim'); await p.waitForTimeout(1500); const last = await d.screenshot({ path: 'shots/android-3-reopened.png' });
const strip = await p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [[i.width >> 1, 8], [8, i.height - 8]].map(([a, b]) => [...x.getImageData(a, b, 1, 1).data.slice(0, 3)].join()); }, 'data:image/png;base64,' + last.toString('base64'));
const dark = strip.every(c => c.split(',').every(n => +n < 100)); console.log('strips behind the clock and gesture bar:', strip, dark ? 'match' : 'TOO LIGHT');
console.log('after closing and reopening:', v); await d.close(); process.exit(v === 'kept on this phone' && dark ? 0 : 1);
