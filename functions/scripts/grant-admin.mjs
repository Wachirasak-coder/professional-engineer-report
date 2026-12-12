import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const uid = process.argv[2];
const projectId = process.env.FIREBASE_PROJECT_ID;
if (!uid || !projectId) {
  console.error('Usage: FIREBASE_PROJECT_ID=<project-id> npm run grant-admin -- <Google user UID>');
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId });
const auth = getAuth();
const user = await auth.getUser(uid);
if (!user.providerData.some(provider => provider.providerId === 'google.com')) {
  throw new Error('บัญชีนี้ไม่ได้เชื่อมกับ Google');
}
await auth.setCustomUserClaims(uid, { ...user.customClaims, admin: true });
console.log('Granted admin statistics access. Sign out and sign in again to refresh the token.');
