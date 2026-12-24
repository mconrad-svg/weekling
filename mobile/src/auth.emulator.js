/* Stand-in used only by the automated tests: same calls, against local emulators with made-up people. */
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithCredential, GoogleAuthProvider, OAuthProvider, signOut as out, deleteUser as del } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
const boot = () => { const app = initializeApp({ apiKey: 'fake', projectId: 'demo-weekling', appId: 'x', authDomain: 'localhost' }), a = getAuth(app); connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }), '127.0.0.1', 8085); return a; };
let a; export const start = async () => { a = boot(); await a.authStateReady(); };
const view = u => u && { uid: u.uid, email: u.email, displayName: u.displayName, providerData: u.providerData.map(p => ({ providerId: p.providerId })) };
export const current = async () => view(a.currentUser);
export const signIn = async which => { const who = window.PERSON || 'ada', id = JSON.stringify({ sub: who + which, email: who + '@example.com', email_verified: true }); if (window.CANCEL) throw Object.assign(new Error('The user canceled the sign-in flow.'), { code: 'canceled' });
  const r = await signInWithCredential(a, which === 'apple' ? new OAuthProvider('apple.com').credential({ idToken: id }) : GoogleAuthProvider.credential(id)); return { user: view(r.user), credential: { authorizationCode: 'code' } }; };
export const onChange = f => onAuthStateChanged(a, u => f(u?.uid || null));
export const signOut = () => out(a);
export const deleteUser = () => del(a.currentUser);
export const revoke = async t => { (window.REVOKED ||= []).push(t); };
