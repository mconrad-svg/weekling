/* Sign-in for the website, in a small window from Google or Apple. Weekling never sees the password. */
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, OAuthProvider, signOut as out, deleteUser as del, revokeAccessToken } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
let a;
export const start = async () => {
  const { emulator, apple, ...config } = window.WEEKLING_FIREBASE, app = initializeApp(config); a = getAuth(app);
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (emulator) { connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8085); }
  await a.authStateReady();
};
const view = u => u && { uid: u.uid, email: u.email, displayName: u.displayName, providerData: u.providerData.map(p => ({ providerId: p.providerId })) };
export const current = async () => view(a.currentUser);
export const onChange = f => onAuthStateChanged(a, u => f(u?.uid || null));
export const signIn = async which => {
  const p = which === 'apple' ? new OAuthProvider('apple.com') : new GoogleAuthProvider();
  if (which === 'apple') { p.addScope('email'); p.addScope('name'); } else p.setCustomParameters({ prompt: 'select_account' });
  const r = await signInWithPopup(a, p), c = which === 'apple' ? OAuthProvider.credentialFromResult(r) : null;
  return { user: view(r.user), credential: { accessToken: c?.accessToken } };
};
export const signOut = () => out(a);
export const deleteUser = () => del(a.currentUser);
export const revoke = t => revokeAccessToken(a, t);
