import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmin, requireGoogleUser, validExportEvent } from '../access.js';

const google = { auth: { uid: 'user-1', token: { firebase: { sign_in_provider: 'google.com' } } } };

test('only authenticated Google users can call the metric functions', () => {
  assert.equal(requireGoogleUser(google), 'user-1');
  assert.throws(() => requireGoogleUser({}), { code: 'unauthenticated' });
  assert.throws(() => requireGoogleUser({ auth: { uid: 'user-1', token: { firebase: { sign_in_provider: 'anonymous' } } } }), { code: 'unauthenticated' });
});

test('admin access comes from a verified token claim, not request data', () => {
  assert.equal(isAdmin({ ...google, data: { admin: true } }), false);
  assert.equal(isAdmin({ auth: { ...google.auth, token: { ...google.auth.token, admin: true } } }), true);
});

test('export events accept only known kinds and UUIDs', () => {
  const eventId = '9cfc5df4-23ad-4f86-a9c6-2cbb51c17290';
  assert.equal(validExportEvent({ kind: 'outstanding', eventId }), true);
  assert.equal(validExportEvent({ kind: 'secret-report', eventId }), false);
  assert.equal(validExportEvent({ kind: 'all', eventId: '../totals' }), false);
});
