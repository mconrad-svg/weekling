/* Works out which reminders to set, from the weeks and the person's choices. No side effects, so it is easy to test. */
export const DEFAULTS = { daily: true, dailyAt: '08:00', weekend: true, weekendDay: 6, weekendAt: '16:00', names: true };
const iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const at = (day, n, hm) => { const [h, m] = hm.split(':'); return new Date(day.getFullYear(), day.getMonth(), day.getDate() + n, +h, +m); };
const short = t => (t.length > 40 ? t.slice(0, 39).trimEnd() + '…' : t);
const list = L => { const s = L.slice(0, 3).map(short); return L.length > 3 ? `${s.join(', ')} and ${L.length - 3} more` : s.length > 1 ? `${s.slice(0, -1).join(', ')} and ${s.at(-1)}` : s[0]; };
/* what is still to do on a day (0 is Monday), in the order of the day, habits with a chosen day included */
export const left = (w, d) => [...(w.items || []).filter(i => i.d === d && !i.done).map(i => ({ s: i.s, t: i.t })), ...(w.habits || []).filter(h => h.at?.[d] && !h.on?.[d]).map(h => ({ s: h.s || 0, t: h.n }))].sort((a, b) => a.s - b.s).map(x => x.t);
export function plan(weeks, set, now = new Date()) {
  const out = [], wd = (now.getDay() + 6) % 7;
  const week = n => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n - (wd + n) % 7));
  if (set.daily) for (let n = 0; n < 14; n++) { // two weeks ahead; refreshed whenever Weekling is used, and quiet after that
    const when = at(now, n, set.dailyAt); if (when <= now) continue;
    const k = week(n), w = weeks[k], L = w?.started ? left(w, (wd + n) % 7) : null;
    out.push({ id: 100 + n, at: when, week: k, title: L?.length ? (L.length === 1 ? 'One thing for today' : `${L.length} things for today`) : 'Good morning from Weekling'.replace('Good morning', +set.dailyAt.slice(0, 2) < 12 ? 'Good morning' : 'Hello'),
      body: !L ? 'This week isn\'t planned yet. Take a few minutes to set it up.' : !L.length ? 'Nothing on your list today. Anything you\'d like to make room for?' : set.names ? list(L) : 'Open Weekling to see your list.' });
  }
  if (set.weekend) for (let n = 0; n < 28; n++) {
    if ((wd + n) % 7 !== set.weekendDay) continue;
    const when = at(now, n, set.weekendAt), next = week(n + 7); if (when <= now || weeks[next]?.started) continue;
    out.push({ id: 200 + Math.floor(n / 7), at: when, week: next, title: 'Plan your next week', body: 'What do you want to do? Take a few minutes to set up the week ahead.' });
  }
  return out;
}
