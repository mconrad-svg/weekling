/* Store pictures, taken from the app's test build showing its own sample week. Run with `npm run shots`. */
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile, mkdir } from 'node:fs/promises';
const { chromium } = createRequire((process.env.NODE_PATH || '/opt/node22/lib/node_modules').split(':')[0] + '/x.js')('playwright');
const at = p => new URL(p, import.meta.url), type = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
createServer(async (q, r) => { const f = q.url.split('?')[0].slice(1) || 'index.html'; try { const b = await readFile(at('../www/' + f)); r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(8134);
const tab = async (p, k) => { await p.click(`#nav a[href="#${k}"]`); await p.waitForSelector(`#nav a[href="#${k}"][aria-current]`); await p.waitForTimeout(250); }, to = (p, sel, gap = 24) => p.evaluate(([s, g]) => { const e = document.querySelector(s); scrollBy(0, e.getBoundingClientRect().top - g); }, [sel, gap]);
const SCENES = [
  ['week', 'Plan your life, not your job.', '#0d4548', '#fff6df', async p => { await tab(p, 'week'); await p.evaluate(() => scrollTo(0, 0)); }],
  ['todo', 'Get it all out of your head', '#ffc933', '#0b3032', async p => { await tab(p, 'clear'); await p.click('button:has-text("Write more")'); await p.fill('#draft', 'Ask Mina about the tent\nPlant the bulbs\nReturn the library books\nPlan a beach day'); await p.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); }); }],
  ['sort', 'Sort what matters, one thing at a time', '#ff8a70', '#0b3032', async p => { await p.click('[data-a=tosort]'); await p.waitForSelector('.deck'); await p.evaluate(() => scrollTo(0, 0)); }],
  ['rings', 'Fill a ring for each habit', '#8fd3f4', '#0b3032', async p => { await tab(p, 'week'); await to(p, '.rings', 150); }],
  ['notes', 'Remember the good bits', '#0d4548', '#fff6df', async p => { await tab(p, 'notes'); await p.evaluate(() => scrollTo(0, 0)); }],
  ['reminders', 'A kind nudge at the right time', '#ffc933', '#0b3032', async p => { await tab(p, 'week'); await p.evaluate(() => scrollTo(0, 0)); await p.click('#me'); await p.click('[data-rems]'); await p.waitForSelector('#rem'); await p.evaluate(() => document.activeElement.blur()); }],
];
const SIZES = { iphone: { w: 1320, h: 2868, view: [402, 840], scale: 3, big: 116 }, ipad: { w: 2064, h: 2752, view: [834, 1090], scale: 2.4, big: 124 }, android: { w: 1080, h: 2160, view: [402, 770], scale: 3, big: 92 } };
const b = await chromium.launch(), font = (await readFile(at('../www/figtree.woff2'))).toString('base64'), logo = await readFile(at('../../brand/logo-on-dark.svg'), 'utf8');
const page = async (w, h, html, path) => { const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await p.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font});font-weight:300 900}*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:F}</style>${html}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path }); await c.close(); };
async function device(name, o) {
  await mkdir(at(name + '/'), { recursive: true });
  const c = await b.newContext({ viewport: { width: o.view[0], height: o.view[1] }, deviceScaleFactor: o.scale, hasTouch: true, isMobile: true }); await c.addInitScript(w => { window.PERSON = w; localStorage.setItem('weekling-tour', '1'); }, 'shots-' + name);
  const p = await c.newPage(); p.setDefaultTimeout(12000); await p.goto('http://localhost:8134/'); await p.click('[data-si=google]'); await p.waitForSelector('.hello'); const skip = p.locator('[data-a=tskip], .tour button:has-text("Skip")').first(); if (await skip.isVisible()) await skip.click();
  await p.addStyleTag({ content: '#note,#toast{display:none!important}*{caret-color:transparent!important;scrollbar-width:none!important}' }); await p.click('.hello [data-a=sample]');
  let n = 0; for (const [id, words, bg, ink, go] of SCENES) { await go(p); await p.waitForTimeout(500); const img = (await p.screenshot()).toString('base64'); const W = Math.round(o.w * .84), pad = Math.round(o.w * .02);
    await page(o.w, o.h, `<body style="background:${bg};color:${ink}"><h1 style="font-size:${o.big}px;line-height:1.08;letter-spacing:-.02em;font-weight:800;text-align:center;text-wrap:balance;margin:0;padding:0 7%;height:${Math.round(o.h * .16)}px;display:grid;place-items:center">${words}</h1><div style="width:${W}px;margin:0 auto;padding:${pad}px;border-radius:${Math.round(o.w * .075)}px;background:#062325;box-shadow:0 30px 90px #0006"><img style="display:block;width:100%;border-radius:${Math.round(o.w * .055)}px" src="data:image/png;base64,${img}"></div>`, at(`${name}/${++n}-${id}.png`).pathname); }
  await c.close();
}
await Promise.all([...Object.entries(SIZES).map(([k, o]) => device(k, o)), page(1024, 500, `<body style="background:#0d4548;color:#fff6df;display:grid;place-content:center;justify-items:center;gap:26px"><div style="width:520px">${logo.replace(/<svg /, '<svg style="width:100%;height:auto;display:block" ')}</div><div style="font-size:44px;font-weight:700">Plan your life, not your job.</div>`, at('google-feature.png').pathname)]);
await b.close(); process.exit(0);
