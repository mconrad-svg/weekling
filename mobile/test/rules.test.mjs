import test, { before, after } from 'node:test'; import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails as no, assertSucceeds as yes } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, collectionGroup, serverTimestamp, writeBatch, increment } from 'firebase/firestore';
let env, ada, bob, out; const D = '2026-12-21', week = { v: 2, started: true, brought: true, aim: 'x', draft: '', sweep: [], items: [{ id: 'a', t: 'hi' }], habits: [], mood: [0,0,0,0,0,0,0], lists: [], days: ['','','','','','',''], wrap: { keep: '', hard: '', next: '' }, cap: null };
const at = (db, uid, id = D) => doc(db, `users/${uid}/weeks/${id}`);
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-weekling', firestore: { host: '127.0.0.1', port: 8085, rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } }); await env.clearFirestore(); ada = env.authenticatedContext('ada').firestore(); bob = env.authenticatedContext('bob').firestore(); out = env.unauthenticatedContext().firestore(); await yes(setDoc(at(ada, 'ada'), week)); });
after(() => env.cleanup());
test('own weeks: read, list, change, delete', async () => { await yes(getDoc(at(ada, 'ada'))); await yes(getDocs(collection(ada, 'users/ada/weeks'))); await yes(updateDoc(at(ada, 'ada'), { cap: [3,3,3,3,3,9,9] })); await yes(setDoc(at(ada, 'ada', 'settings'), { toured: true })); await yes(setDoc(at(ada, 'ada', '2026-12-14'), week)); await yes(deleteDoc(at(ada, 'ada', '2026-12-14'))); });
test('someone else cannot read, list, write or delete', async () => { await no(getDoc(at(bob, 'ada'))); await no(getDocs(collection(bob, 'users/ada/weeks'))); await no(setDoc(at(bob, 'ada'), week)); await no(updateDoc(at(bob, 'ada'), { aim: 'y' })); await no(deleteDoc(at(bob, 'ada'))); await no(getDocs(collectionGroup(bob, 'weeks'))); });
test('signed out gets nothing', async () => { await no(getDoc(at(out, 'ada'))); await no(setDoc(at(out, 'ada'), week)); await no(getDocs(collectionGroup(out, 'weeks'))); });
test('odd data is refused', async () => { await no(setDoc(at(ada, 'ada'), { ...week, admin: true })); await no(setDoc(at(ada, 'ada'), { ...week, v: 9 })); await no(setDoc(at(ada, 'ada', 'notaweek'), week)); await no(setDoc(at(ada, 'ada'), { ...week, aim: 'x'.repeat(3000) })); await no(setDoc(at(ada, 'ada'), { ...week, items: 'x' })); await no(setDoc(at(ada, 'ada', 'settings'), { toured: 'x' })); await no(setDoc(doc(ada, 'users/ada'), { a: 1 })); await no(setDoc(doc(ada, 'other/x'), { a: 1 })); });
test('feedback: anyone can send, nobody can read or change', async () => {
  const f = { text: 'Hello', from: 'website', at: serverTimestamp() }, to = (db, id = 'a') => doc(db, 'feedback/' + id);
  await yes(setDoc(to(out), f)); await yes(setDoc(to(ada, 'b'), { ...f, reply: 'me', from: 'app' })); await yes(setDoc(to(out, 'long'), { ...f, text: 'x'.repeat(4000) }));
  for (const db of [out, ada]) { await no(getDoc(to(db))); await no(getDocs(collection(db, 'feedback'))); await no(setDoc(to(db), f)); await no(deleteDoc(to(db))); }
  for (const x of [{ text: '' }, { text: 5 }, { text: 'x'.repeat(4001) }, { reply: 'x'.repeat(201) }, { from: 'x' }, { extra: 1 }, { at: new Date(0) }]) await no(setDoc(to(out, 'bad'), { ...f, ...x }));
  await no(setDoc(to(out, 'bad'), { text: 'x', from: 'app' }));
});
test('counting weeks: one step per account at a time, and no reading totals', async () => {
  const S = '2026-12-28', add = (db, uid, n, { since = S, to = S, key = 'week_' + String(n).padStart(2, '0'), by = 1, mark = true, total = true, more = {} } = {}) => { const b = writeBatch(db); if (mark) b.set(doc(db, `users/${uid}/count/weeks`), { since, n }); if (total) b.set(doc(db, 'counts/' + to), { [key]: increment(by), ...more }, { merge: true }); return b.commit(); };
  await yes(add(ada, 'ada', 1)); await yes(add(bob, 'bob', 1)); await yes(add(ada, 'ada', 2));
  await env.withSecurityRulesDisabled(async c => { const d = (await getDoc(doc(c.firestore(), 'counts/' + S))).data(); if (d.week_01 !== 2 || d.week_02 !== 1) throw new Error(JSON.stringify(d)); });
  await no(add(ada, 'ada', 2)); await no(add(ada, 'ada', 4)); await no(add(ada, 'ada', 3, { by: 5 })); await no(add(ada, 'ada', 3, { key: 'week_01' })); await no(add(ada, 'ada', 3, { to: '2026-12-21' })); await no(add(ada, 'ada', 3, { since: '2026-12-21', to: '2026-12-21' })); await no(add(ada, 'ada', 3, { mark: false })); await no(add(ada, 'bob', 2)); await no(add(ada, 'ada', 3, { more: { note: 'x' } })); await no(add(out, 'ada', 3));
  for (const db of [ada, out]) { await no(getDoc(doc(db, 'counts/' + S))); await no(getDocs(collection(db, 'counts'))); await no(deleteDoc(doc(db, 'counts/' + S))); }
  await no(getDoc(doc(bob, 'users/ada/count/weeks'))); await yes(getDoc(doc(ada, 'users/ada/count/weeks'))); await yes(deleteDoc(doc(ada, 'users/ada/count/weeks')));
});
