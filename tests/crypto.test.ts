import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnvelope, decryptData, encryptData, unlockWithPassphrase, unlockWithRecoveryKey } from '../src/crypto';

test('report content is encrypted and bound to the user-held secret', async () => {
  const created = await createEnvelope('my private passphrase 123', { name: 'Private Engineer', license: 'กว.12345' });
  assert.equal(JSON.stringify(created.envelope).includes('Private Engineer'), false);
  const opened = await unlockWithPassphrase(created.envelope, 'my private passphrase 123');
  assert.deepEqual(await decryptData(opened, created.envelope.data), { name: 'Private Engineer', license: 'กว.12345' });
  await assert.rejects(unlockWithPassphrase(created.envelope, 'wrong passphrase'));
  const recoveryOpened = await unlockWithRecoveryKey(created.envelope, created.recoveryKey);
  assert.deepEqual(await decryptData(recoveryOpened, created.envelope.data), { name: 'Private Engineer', license: 'กว.12345' });
});

test('re-encryption keeps cleartext out of the envelope', async () => {
  const created = await createEnvelope('private passphrase', { statement: 'New private content' });
  const updated = await encryptData(created.dataKey, { statement: 'New private content' });
  assert.equal(JSON.stringify(updated).includes('New private content'), false);
  assert.deepEqual(await decryptData(created.dataKey, updated), { statement: 'New private content' });
});
