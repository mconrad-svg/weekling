/* Works out which reminders to set, from the weeks and the person's choices. No side effects, so it is easy to test. */
export const PARTS = ['morning', 'afternoon', 'evening'];
/* a kind word with each one, a different one each day */
const CHEER = [
  ['A good start sets up the day.', 'You\'ve got this. Start here.', 'Do it now and enjoy the rest of the day.', 'A small start still counts.'],
  ['Now\'s a good time. You\'ve got this.', 'A little progress goes a long way.', 'You\'ll be glad you did.', 'Pick a good moment and go for it.'],
  ['Finish the day on a good note.', 'You\'ve got this. Then put your feet up.', 'A little effort now, a lighter tomorrow.', 'End the day with something done.']];
export const DEFAULTS = { morning: true, morningAt: '08:00', afternoon: true, afternoonAt: '12:00', evening: true, eveningAt: '17:00', weekend: true, weekendDay: 6, weekendAt: '16:00', names: true };
const iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const at = (day, n, hm) => { const [h, m] = hm.split(':'); return new Date(day.getFullYear(), day.getMonth(), day.getDate() + n, +h, +m); };
const short = t => (t.length > 40 ? t.slice(0, 39).trimEnd() + '…' : t);
const list = L => { const s = L.slice(0, 3).map(short); return L.length > 3 ? `${s.join(', ')} and ${L.length - 3} more` : s.length > 1 ? `${s.slice(0, -1).join(', ')} and ${s.at(-1)}` : s[0]; };
/* what is still to do in one part of a day (0 is Monday, 0 is morning), habits with a chosen day included */
export const left = (w, d, part) => [...(w.items || []).filter(i => i.d === d && !i.done && (i.s || 0) === part).map(i => i.t), ...(w.habits || []).filter(h => h.at?.[d] && !h.on?.[d] && (h.s || 0) === part).map(h => h.n)];
export function plan(weeks, set, now = new Date()) {
  const out = [], wd = (now.getDay() + 6) % 7;
  const week = n => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n - (wd + n) % 7));
  for (let n = 0; n < 14; n++) PARTS.forEach((name, part) => { // two weeks ahead; refreshed whenever Weekling is used, and quiet after that
    const when = at(now, n, set[name + 'At']); if (!set[name] || when <= now) return;
    const k = week(n), w = weeks[k], L = w?.started ? left(w, (wd + n) % 7, part) : [], cheer = CHEER[part][when.getDate() % 4];
    if (!L.length) return; // only when something is planned for that part of the day
    const one = L.length === 1, count = `${one ? 'One thing' : L.length + ' things'} for this ${name}`;
    out.push({ id: 100 + n * 3 + part, at: when, week: k, title: set.names && one ? `This ${name}: ${short(L[0])}` : count, body: set.names && !one ? `${list(L)}. ${cheer}` : cheer });
  });
  if (set.weekend) for (let n = 0; n < 28; n++) {
    if ((wd + n) % 7 !== set.weekendDay) continue;
    const when = at(now, n, set.weekendAt), next = week(n + 7); if (when <= now || weeks[next]?.started) continue;
    out.push({ id: 200 + Math.floor(n / 7), at: when, week: next, title: 'Plan your next week', body: 'What do you want to do? Take a few minutes to set up the week ahead.' });
  }
  return out;
}
