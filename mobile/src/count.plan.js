/* the weeks someone has planned so far: at least one card on a day, and not still to come */
const day = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
export function planned(weeks, now = new Date()) {
  const monday = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7));
  return Object.keys(weeks).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && k <= monday && weeks[k].started && weeks[k].items?.some(x => x.d != null)).sort().slice(0, 52);
}
