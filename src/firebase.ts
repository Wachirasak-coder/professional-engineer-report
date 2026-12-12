import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import type { Report } from './data';

const config = { apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID };
export const cloudEnabled = Object.values(config).every(Boolean);
const app = cloudEnabled ? (getApps()[0] ?? initializeApp(config)) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
export function watchUser(callback: (user: User | null) => void) { return auth ? onAuthStateChanged(auth, callback) : () => {}; }
export async function login() { if (!auth) throw new Error('ยังไม่ได้ตั้งค่า Google Login'); return signInWithPopup(auth, new GoogleAuthProvider()); }
export async function logout() { if (auth) await signOut(auth); }
export async function loadCloud(uid: string): Promise<Report | null> { if (!db) return null; const snap = await getDoc(doc(db,'reports',uid)); return snap.exists() ? snap.data() as Report : null; }
export async function saveCloud(uid: string, report: Report) { if (!db) return; await setDoc(doc(db,'reports',uid),report); }
