/* Adds to shared totals of how many weeks people have planned, grouped by the week they began. A total holds no names,
   ids or anything written; `users/{uid}/count/weeks` remembers what an account has already added, so nothing counts twice. */
import { FirebaseFirestore as store, FieldValue } from '@capacitor-firebase/firestore';
import { planned } from './count.plan.js';
const mine = uid => `users/${uid}/count/weeks`;
export function countWeeks(uid) {
  let n = null, since, timer, busy = false, tries = 0, over = false;
  const run = async () => {
    const app = window.weeklingApp; if (over || busy || tries > 3 || navigator.onLine === false || !app?.ready()) return;
    const L = planned(app.weeks()); if (!L.length || n >= L.length) return; busy = true;
    try {
      if (n === null) { const { snapshot } = await store.getDocument({ reference: mine(uid) }); if (snapshot.metadata.fromCache) return; n = snapshot.data?.n || 0; since = snapshot.data?.since || L[0]; }
      while (n < L.length && !over) {
        const next = n + 1;
        await store.writeBatch({ operations: [
          { type: 'set', reference: mine(uid), data: { since, n: next } },
          { type: 'set', reference: `counts/${since}`, data: { ['week_' + String(next).padStart(2, '0')]: FieldValue.increment(1) }, options: { merge: true } }] });
        n = next;
      }
    } catch { n = null; tries++; } // another device got there first, or the connection went: look again next time
    finally { busy = false; }
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(run, 3000); };
  addEventListener('weekling', soon); soon();
  return { stop() { over = true; clearTimeout(timer); removeEventListener('weekling', soon); } };
}
export async function eraseCount(uid) { try { await store.deleteDocument({ reference: mine(uid) }); } catch (e) { if (!/permission/i.test(`${e?.code} ${e?.message}`)) throw e; } }
