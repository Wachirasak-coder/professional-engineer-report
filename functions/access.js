import { HttpsError } from 'firebase-functions/v2/https';

export function requireGoogleUser(request) {
  const uid = request.auth?.uid;
  const provider = request.auth?.token?.firebase?.sign_in_provider;
  if (!uid || provider !== 'google.com') {
    throw new HttpsError('unauthenticated', 'เข้าสู่ระบบด้วย Google ก่อนใช้งาน');
  }
  return uid;
}

export function isAdmin(request) {
  return request.auth?.token?.admin === true;
}

export function validExportEvent(data) {
  const { kind, eventId } = data ?? {};
  return ['all', 'profile', 'works', 'statement', 'outstanding'].includes(kind) &&
    typeof eventId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId);
}
