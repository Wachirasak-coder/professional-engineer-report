import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type { CloudReport, EncryptedReport } from './vault';

const config = { apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID };
export const cloudEnabled = Object.values(config).every(Boolean);
const app = cloudEnabled ? (getApps()[0] ?? initializeApp(config)) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const functions = app ? getFunctions(app, 'asia-southeast1') : null;
export function watchUser(callback: (user: User | null) => void) { return auth ? onAuthStateChanged(auth, callback) : () => {}; }
export async function login() { if (!auth) throw new Error('ยังไม่ได้ตั้งค่า Google Login'); return signInWithPopup(auth, new GoogleAuthProvider()); }
export async function logout() { if (auth) await signOut(auth); }
export async function loadCloud(uid: string): Promise<CloudReport | null> { if (!db) return null; const snap = await getDoc(doc(db,'reports',uid)); return snap.exists() ? snap.data() as CloudReport : null; }
export async function saveCloud(uid: string, report: EncryptedReport) { if (!db) throw new Error('ยังไม่ได้ตั้งค่า Firebase'); await setDoc(doc(db,'reports',uid),report); }
export async function registerUser() { if (functions) await httpsCallable(functions, 'registerUser')(); }
export async function recordExport(kind: 'all' | 'profile' | 'works' | 'statement' | 'outstanding') {
  if (functions) await httpsCallable(functions, 'recordExport')({ kind, eventId: crypto.randomUUID() });
}
export async function getAdminStats(): Promise<{ users: number; exports: number }> {
  if (!functions) throw new Error('ยังไม่ได้ตั้งค่า Firebase');
  const result = await httpsCallable<undefined, { users: number; exports: number }>(functions, 'getAdminStats')();
  return result.data;
}
