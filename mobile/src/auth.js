import { FirebaseAuthentication as auth } from '@capacitor-firebase/authentication';
export const start = async () => {};
export const current = async () => (await auth.getCurrentUser()).user;
export const signIn = async which => { const r = which === 'apple' ? await auth.signInWithApple({ scopes: ['email', 'name'] }) : await auth.signInWithGoogle(); return { user: r.user, credential: r.credential }; };
export const signOut = () => auth.signOut();
export const deleteUser = () => auth.deleteUser();
export const revoke = token => auth.revokeAccessToken({ token });
