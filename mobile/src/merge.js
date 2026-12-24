/* Joining a week kept on the phone with the same week already in an account. Nothing written is ever dropped,
   and joining twice gives the same answer, so an interrupted move can simply run again. */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const text = (a, b, sep = '\n') => { a = a || ''; b = b || ''; if (!b || a.includes(b)) return a; if (!a || b.includes(a)) return b; return a + sep + b; };
const byId = (a = [], b = [], join) => { const out = a.map(x => { const y = b.find(z => z.id === x.id); return y && join ? join(x, y) : x; }); for (const y of b) if (!out.some(x => x.id === y.id)) out.push(y); return out; };

export function mergeWeek(a, b) {
  if (!a) return b;
  if (!b || same(a, b)) return a;
  const seven = f => Array.from({ length: 7 }, (_, i) => f(i));
  const habits = (a.habits || []).map(h => ({ ...h }));
  for (const h of b.habits || []) {
    const x = habits.find(y => y.id === h.id || y.n.trim().toLowerCase() === h.n.trim().toLowerCase());
    if (x) x.on = seven(i => (x.on?.[i] || h.on?.[i] ? 1 : 0)); else habits.push(h);
  }
  return {
    ...b, ...a,
    started: !!(a.started || b.started), brought: !!(a.brought || b.brought),
    aim: text(a.aim, b.aim, ' / '), draft: text(a.draft, b.draft),
    sweep: byId(a.sweep, b.sweep), items: byId(a.items, b.items), habits,
    lists: byId(a.lists, b.lists, (x, y) => ({ ...x, items: byId(x.items, y.items) })),
    mood: seven(i => a.mood?.[i] || b.mood?.[i] || 0),
    days: seven(i => text(a.days?.[i], b.days?.[i])),
    wrap: Object.fromEntries(['keep', 'hard', 'next'].map(k => [k, text(a.wrap?.[k], b.wrap?.[k])])),
    cap: a.cap ?? b.cap ?? null,
  };
}
const empty = v => v == null || v === '' || v === false || (Array.isArray(v) ? v.every(empty) || v.every(x => x === 0) : typeof v === 'object' && Object.values(v).every(empty));
/* the fields of a new week that say something; used while the account's own copy hasn't been seen yet */
export const filled = d => Object.fromEntries(Object.entries(d).filter(([k, v]) => k === 'v' || !empty(v)));
