/* Weeks for someone without an account, kept in the app's own storage on this phone. */
import { Preferences } from '@capacitor/preferences';
const KEY = 'weeks';
const copy = o => JSON.parse(JSON.stringify(o));
export const readDevice = async () => JSON.parse((await Preferences.get({ key: KEY })).value || '{}');
export const clearDevice = () => Preferences.remove({ key: KEY });
export async function deviceDb() {
  const all = await readDevice(), heard = new Set();
  let line = Promise.resolve();
  const snap = () => ({ metadata: { fromCache: false, hasPendingWrites: false }, docs: Object.keys(all).map(id => ({ id, data: () => copy(all[id]) })) });
  const save = () => (line = line.catch(() => {}).then(() => Preferences.set({ key: KEY, value: JSON.stringify(all) })));
  const write = async f => { f(); await save(); heard.forEach(h => h(snap())); };
  return { collection: () => ({
    onSnapshot(next) { heard.add(next); setTimeout(() => next(snap()), 0); },
    doc: id => ({ set: d => write(() => { all[id] = copy(d); }), update: d => write(() => { all[id] = { ...all[id], ...copy(d) }; }) }),
  }) };
}
