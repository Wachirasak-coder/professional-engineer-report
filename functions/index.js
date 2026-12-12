import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { isAdmin, requireGoogleUser, validExportEvent } from './access.js';

initializeApp();
const db = getFirestore();
const options = { region: 'asia-southeast1' };
const totalsRef = db.doc('privateMetrics/totals');

// These documents contain counters and pseudonymous IDs only, never report contents.
export const registerUser = onCall(options, async request => {
  const uid = requireGoogleUser(request);
  const markerRef = db.doc(`privateMetricUsers/${uid}`);
  await db.runTransaction(async transaction => {
    if ((await transaction.get(markerRef)).exists) return;
    transaction.create(markerRef, { createdAt: FieldValue.serverTimestamp() });
    transaction.set(totalsRef, { users: FieldValue.increment(1) }, { merge: true });
  });
  return { ok: true };
});

export const recordExport = onCall(options, async request => {
  const uid = requireGoogleUser(request);
  const { kind, eventId } = request.data ?? {};
  if (!validExportEvent(request.data)) {
    throw new HttpsError('invalid-argument', 'ข้อมูลการส่งออกไม่ถูกต้อง');
  }
  const eventRef = db.doc(`privateMetricExports/${uid}_${eventId}`);
  await db.runTransaction(async transaction => {
    if ((await transaction.get(eventRef)).exists) return;
    transaction.create(eventRef, { uid, kind, createdAt: FieldValue.serverTimestamp() });
    transaction.set(totalsRef, { exports: FieldValue.increment(1) }, { merge: true });
  });
  return { ok: true };
});

export const getAdminStats = onCall(options, async request => {
  requireGoogleUser(request);
  if (!isAdmin(request)) {
    throw new HttpsError('permission-denied', 'ไม่มีสิทธิ์ดูสถิติผู้ดูแล');
  }
  const data = (await totalsRef.get()).data() ?? {};
  return {
    users: Number.isSafeInteger(data.users) ? data.users : 0,
    exports: Number.isSafeInteger(data.exports) ? data.exports : 0,
  };
});
