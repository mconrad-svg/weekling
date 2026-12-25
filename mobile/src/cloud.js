/* Weeks for someone with an account: Firestore, which keeps a copy on the phone and catches up when it's back online. */
import { FirebaseFirestore as store } from '@capacitor-firebase/firestore';
import { filled, mergeWeek } from './merge.js';
import { countWeeks, eraseCount } from './count.js';
const copy = o => JSON.parse(JSON.stringify(o)), wait = ms => new Promise(r => setTimeout(r, ms));
const path = (uid, id) => `users/${uid}/weeks${id ? '/' + id : ''}`;
/* asks the server, not the phone's copy; rejects or says no while offline */
const reached = async uid => (await store.getDocument({ reference: path(uid, 'settings') })).snapshot.metadata.fromCache === false;

export function cloudDb(uid, { onTrouble }) {
  let confirmed = false, waiting = false, closed = false, stop = null; const count = countWeeks(uid);
  /* a write is safe once it's queued on the phone, so being offline must not hold up the next one */
  const settle = p => { p.catch(e => { if (!closed) onTrouble(e); }); return Promise.race([p, wait(navigator.onLine === false ? 300 : 4000)]); };
  const db = { collection: () => ({
    onSnapshot(next, fail) {
      let opened = false;
      const give = docs => {
        opened = true; waiting = docs.some(d => d.metadata.hasPendingWrites);
        next({ metadata: { fromCache: false, hasPendingWrites: waiting }, docs: docs.map(d => ({ id: d.id, data: () => copy(d.data) })) });
      };
      const confirmEmpty = async () => {
        while (!opened && !closed) { try { if (await reached(uid)) { confirmed = true; if (!opened) give([]); return; } } catch (e) { if (/permission/i.test(e?.code + e?.message)) return fail(e); } await wait(2500); }
      };
      let asking = false;
      store.addCollectionSnapshotListener({ reference: path(uid), includeMetadataChanges: true }, (ev, err) => {
        if (closed) return;
        if (err) return fail(err);
        const docs = ev?.snapshots || [];
        if (docs.length && docs.every(d => !d.metadata.fromCache)) confirmed = true;
        if (docs.length || opened) return give(docs);
        if (!asking) { asking = true; confirmEmpty(); }
      }).then(id => { stop = id; }, fail);
    },
    doc: id => ({
      set(d) { if (closed) return Promise.resolve(); const partial = !confirmed && id !== 'settings'; return settle(store.setDocument({ reference: path(uid, id), data: partial ? filled(copy(d)) : copy(d), merge: partial })); },
      update(d) { return closed ? Promise.resolve() : settle(store.updateDocument({ reference: path(uid, id), data: copy(d) })); },
    }),
  }) };
  return { db, waiting: () => waiting, async close() { closed = true; count.stop(); if (stop) await store.removeSnapshotListener({ callbackId: stop }).catch(() => {}); } };
}

/* moves weeks from the phone into the account; the phone's copy is only cleared by the caller after this succeeds */
export async function moveIn(uid, weeks) {
  if (!(await reached(uid))) throw new Error('offline');
  const { snapshots } = await store.getCollection({ reference: path(uid) }), there = Object.fromEntries(snapshots.map(d => [d.id, d.data]));
  for (const [id, w] of Object.entries(weeks)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(id)) continue;
    await Promise.race([store.setDocument({ reference: path(uid, id), data: copy(mergeWeek(there[id], w)) }), wait(20000).then(() => { throw new Error('offline'); })]);
  }
}
export async function eraseCloud(uid) {
  if (!(await reached(uid))) throw new Error('offline');
  await eraseCount(uid);
  const { snapshots } = await store.getCollection({ reference: path(uid) });
  for (let i = 0; i < snapshots.length; i += 400)
    await store.writeBatch({ operations: snapshots.slice(i, i + 400).map(d => ({ type: 'delete', reference: path(uid, d.id) })) });
}
/* removes the signed-out person's copy from the phone */
export async function forgetCloud() { await store.terminate().catch(() => {}); return store.clearPersistence().then(() => true, () => false); }
