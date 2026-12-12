import test from 'node:test';
import assert from 'node:assert/strict';
import { createVault, encryptReport, recoverVault, unlockVault } from '../src/vault';
import { emptyReport } from '../src/data';

test('report content is encrypted and bound to its owner UID', async () => {
  const report = emptyReport();
  report.profile.name = 'Private Engineer';
  report.profile.license = 'กว.12345';
  const created = await createVault(report, 'my private passphrase 123', 'user-a');
  assert.equal(created.record.version, 2);
  assert.equal(JSON.stringify(created.record).includes('Private Engineer'), false);
  assert.equal((await unlockVault(created.record, 'my private passphrase 123', 'user-a')).report.profile.name, 'Private Engineer');
  await assert.rejects(unlockVault(created.record, 'wrong passphrase', 'user-a'));
  await assert.rejects(unlockVault(created.record, 'my private passphrase 123', 'user-b'));
});

test('recovery replaces both the passphrase and Recovery Key', async () => {
  const report = emptyReport();
  report.profile.license = 'กว.12345';
  const created = await createVault(report, 'old private passphrase', 'user-a');
  const recovered = await recoverVault(created.record, created.recoveryKey, 'new private passphrase', 'user-a');
  assert.equal(recovered.report.profile.license, 'กว.12345');
  assert.notEqual(recovered.recoveryKey, created.recoveryKey);
  await assert.rejects(unlockVault(recovered.record, 'old private passphrase', 'user-a'));
  await assert.rejects(recoverVault(recovered.record, created.recoveryKey, 'another passphrase', 'user-a'));
  const opened = await unlockVault(recovered.record, 'new private passphrase', 'user-a');
  assert.equal(opened.report.profile.license, 'กว.12345');
  const updated = await encryptReport({ ...opened.report, statement: 'New private content' }, opened.vault, 'user-a');
  assert.equal(JSON.stringify(updated).includes('New private content'), false);
  assert.equal((await unlockVault(updated, 'new private passphrase', 'user-a')).report.statement, 'New private content');
});
