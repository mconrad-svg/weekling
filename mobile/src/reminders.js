/* Reminders, set by the phone itself. Nothing is sent to a server for them. */
import { Preferences } from '@capacitor/preferences';
import * as notify from './notify.js';
import { plan, DEFAULTS, PARTS } from './reminders.plan.js';
const KEY = 'reminders', planner = () => window.weeklingApp;
let set = null, ui, timer, last = '', queue = Promise.resolve(), offered = false, goTo = null;
const save = async s => { set = s; await Preferences.set({ key: KEY, value: JSON.stringify(s) }); };
const refresh = () => (queue = queue.then(async () => {
  if (!set?.on || !planner()?.ready()) return;
  const L = plan(planner().weeks(), set), now = JSON.stringify(L); if (now === last) return;
  if (!(await notify.allowed())) return;
  await notify.setAll(L); last = now;
}).catch(e => console.error('Reminders:', e?.message || e)));
/* signing out: the next person must not see this one's tasks */
export const stop = async () => { clearTimeout(timer); set = null; await queue; await notify.clear(true).catch(() => {}); await Preferences.remove({ key: KEY }); last = ''; };
const DENIED = '<h2>Notifications are off</h2><p>Your phone isn\'t letting Weekling send notifications. Turn them on in your phone\'s settings, under Weekling, then come back here.</p><button class="b" data-close>OK</button>';
async function turnOn(s) { if (!(await notify.allow())) { await save({ ...s, on: false }); return ui.open(DENIED); } last = ''; await save({ ...s, on: true }); await refresh(); ui.close(); }
export function settings() {
  const s = { ...DEFAULTS, ...set }, on = set ? set.on : true, c = (n, v) => `<input type="checkbox" name="${n}" ${v ? 'checked' : ''}>`;
  ui.open(`<h2>Reminders</h2><form id="rem"><p class="rh"><b>Through the day</b>Sent only when something you planned for then isn't done yet.</p>${PARTS.map(k => `<div class="rp"><label>${c(k, on && s[k])}${k[0].toUpperCase() + k.slice(1)}</label><input type="time" name="${k}At" aria-label="${k[0].toUpperCase() + k.slice(1)} time" value="${s[k + 'At']}" required></div>`).join('')}
<label class="rm">${c('weekend', on && s.weekend)}<span><b>Each weekend</b>A nudge to plan the next week. Skipped if you already have.</span></label><div class="rt"><select name="weekendDay" aria-label="Day"><option value="5" ${s.weekendDay === 5 ? 'selected' : ''}>Saturday</option><option value="6" ${s.weekendDay === 6 ? 'selected' : ''}>Sunday</option></select> at <input type="time" name="weekendAt" aria-label="Weekend time" value="${s.weekendAt}" required></div>
<label class="rm">${c('names', s.names)}<span><b>Show my tasks in the reminder</b>Turn off if others might see your phone</span></label><div class="row"><button class="b">Save</button><button type="button" class="g" data-close>Cancel</button></div></form>`);
  // choosing a time means wanting that reminder
  document.getElementById('rem').onchange = e => { const f = e.currentTarget, box = e.target.name.replace(/(At|Day)$/, ''); if (box !== e.target.name) f.elements[box].checked = true; };
  document.getElementById('rem').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), n = { ...Object.fromEntries(PARTS.flatMap(k => [[k, f.has(k)], [k + 'At', f.get(k + 'At')]])), weekend: f.has('weekend'), names: f.has('names'), weekendAt: f.get('weekendAt'), weekendDay: +f.get('weekendDay') };
    if (n.weekend || PARTS.some(k => n[k])) return turnOn(n);
    await save({ ...n, on: false }); last = ''; await notify.clear(true).catch(() => {}); ui.close();
  };
}
/* asked once, when it first makes sense: something is on a day */
function offer() {
  if (set || offered || document.querySelector('dialog[open]') || planner().busy()) return;
  if (!Object.values(planner().weeks()).some(w => w.started && w.items.some(i => i.d != null))) return;
  offered = true;
  ui.open('<h2>Want a reminder?</h2><p>Weekling can cheer you on each morning, afternoon and evening, but only when you\'ve planned something for then. On Sunday afternoon it can also nudge you to plan the next week.</p><div class="row"><button class="b" data-rem="on">Turn on reminders</button><button class="g" data-rem="no">No thanks</button></div><p class="fine">You can change the times later under Account.</p>');
}
const visit = () => { if (goTo && planner()?.ready()) { const k = goTo; goTo = null; if (ui.close) ui.close(); planner().show(k); } };
export async function start(dialog) {
  ui = dialog; set = JSON.parse((await Preferences.get({ key: KEY })).value || 'null');
  dialog.box.addEventListener('click', e => { const r = e.target.closest('[data-rem]')?.dataset.rem; if (r === 'on') turnOn(DEFAULTS); else if (r === 'no') { save({ ...DEFAULTS, on: false }); ui.close(); } });
  window.weeklingReminders = settings;
  const soon = () => { clearTimeout(timer); timer = setTimeout(() => { visit(); refresh(); offer(); }, 900); };
  addEventListener('weekling', soon); document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (document.hidden) refresh(); else soon(); }); soon();
  notify.onOpen(k => { if (k) { goTo = k; visit(); } });
}
