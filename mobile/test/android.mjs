/* Opens the installed Android app, starts a week, closes the app completely and checks the week is still there. */
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { _android } = createRequire(import.meta.url)('playwright'), id = 'app.weekling.planner', sh = c => execSync('adb shell ' + c).toString();
const [d] = await _android.devices(); d.setDefaultTimeout(90000);
const open = async () => { sh(`am start -W -n ${id}/.MainActivity`); const p = await (await d.webView({ pkg: id })).page(); p.setDefaultTimeout(60000); return p; };
let p = await open(); await p.waitForSelector('#tour[open]'); await d.screenshot({ path: 'shots/android-1-first-open.png' });
await p.evaluate(() => document.querySelector('[data-a=tskip]').click()); await p.evaluate(() => document.querySelector('.hello [data-a=start]').click()); await p.evaluate(() => document.querySelector('#nav a[href="#week"]').click());
await p.waitForSelector('#aim'); await p.fill('#aim', 'kept on this phone'); await p.waitForTimeout(2500); await d.screenshot({ path: 'shots/android-2-week.png' });
sh(`am force-stop ${id}`); await new Promise(r => setTimeout(r, 1500)); p = await open(); await p.waitForSelector('#aim'); const v = await p.inputValue('#aim'); await d.screenshot({ path: 'shots/android-3-reopened.png' });
console.log('after closing and reopening:', v); await d.close(); process.exit(v === 'kept on this phone' ? 0 : 1);
