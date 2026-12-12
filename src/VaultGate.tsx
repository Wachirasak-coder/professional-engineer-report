import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { emptyReport, type Report } from './data';
import { logout, saveCloud } from './firebase';
import { createVault, isEncryptedReport, isLegacyReport, recoverVault, unlockVault, type CloudReport, type EncryptedReport, type VaultKey } from './vault';
import './access.css';

type Props = {
  user: User;
  saved: CloudReport | null;
  onReady: (report: Report, vault: VaultKey) => void;
};
type Pending = { report: Report; vault: VaultKey; record: EncryptedReport; recoveryKey: string };

export function VaultGate({ user, saved, onReady }: Props) {
  const [phase, setPhase] = useState<'setup' | 'unlock' | 'recover' | 'backup'>(isEncryptedReport(saved) ? 'unlock' : 'setup');
  const [passphrase, setPassphrase] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (phase !== 'unlock' && (passphrase.length < 12 || passphrase !== confirmation)) {
      setError('ตั้งรหัสลับอย่างน้อย 12 ตัวอักษร และกรอกให้ตรงกัน');
      return;
    }
    setBusy(true);
    try {
      if (phase === 'unlock' && isEncryptedReport(saved)) {
        const opened = await unlockVault(saved, passphrase, user.uid);
        setPassphrase('');
        onReady(opened.report, opened.vault);
      } else if (phase === 'recover' && isEncryptedReport(saved)) {
        const recovered = await recoverVault(saved, recoveryInput, passphrase, user.uid);
        setPending(recovered);
        setPassphrase(''); setConfirmation(''); setRecoveryInput('');
        setPhase('backup');
      } else if (phase === 'setup') {
        const report = saved && isLegacyReport(saved)
          ? { ...saved, histories: saved.histories || [], outstandingReports: saved.outstandingReports || [] }
          : emptyReport();
        const created = await createVault(report, passphrase, user.uid);
        setPending({ ...created, report });
        setPassphrase(''); setConfirmation('');
        setPhase('backup');
      }
    } catch {
      setError(phase === 'unlock' ? 'รหัสลับไม่ถูกต้อง หรือเอกสารเสียหาย' : phase === 'recover' ? 'Recovery Key ไม่ถูกต้อง หรือเอกสารเสียหาย' : 'สร้างรหัสลับไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setBusy(false);
    }
  }

  async function finishBackup() {
    if (!pending || !acknowledged) return;
    setBusy(true); setError('');
    try {
      await saveCloud(user.uid, pending.record);
      onReady(pending.report, pending.vault);
      setPending(null);
    } catch {
      setError('บันทึกข้อมูลเข้ารหัสไม่สำเร็จ กรุณาตรวจการเชื่อมต่อแล้วลองใหม่');
    } finally {
      setBusy(false);
    }
  }

  return <main className="access-page"><div className="access-card vault-card">
    {saved && !isEncryptedReport(saved) && !isLegacyReport(saved) ? <><h1>เปิดเอกสารไม่ได้</h1><p>รูปแบบข้อมูลในบัญชีนี้ไม่รองรับ ระบบจะไม่เขียนทับข้อมูลเดิม</p><button className="secondary" onClick={() => void logout()}>ออกจากระบบ</button></> : <>
    <div className="kicker">PRIVATE REPORT VAULT</div>
    <h1>{phase === 'unlock' ? 'ปลดล็อกเอกสาร' : phase === 'recover' ? 'กู้คืนเอกสาร' : phase === 'backup' ? 'เก็บ Recovery Key' : 'ตั้งรหัสลับเอกสาร'}</h1>
    {phase === 'setup' && <p>{saved ? 'พบเอกสารเดิมในบัญชีนี้ ตั้งรหัสลับเพื่อย้ายไปเก็บแบบเข้ารหัส' : 'ตั้งรหัสลับสำหรับเข้ารหัสเอกสารในเบราว์เซอร์ก่อนบันทึกบนคลาวด์'} รหัสลับนี้ไม่ถูกส่งไปยังผู้ดูแลหรือ Firebase</p>}
    {phase === 'unlock' && <p>ใส่รหัสลับที่คุณตั้งไว้เพื่อเปิดเอกสาร หากลืมให้ใช้ Recovery Key</p>}
    {phase === 'recover' && <p>ใช้ Recovery Key ที่เก็บไว้ ตั้งรหัสลับใหม่ แล้วระบบจะออก Recovery Key ชุดใหม่ให้</p>}
    {phase === 'backup' && pending && <>
      <p>คัดลอก Recovery Key นี้ไปเก็บในที่ปลอดภัย ระบบจะแสดงเพียงครั้งเดียว หากทำรหัสลับและ Recovery Key หายพร้อมกัน จะกู้คืนเอกสารไม่ได้</p>
      <code className="recovery-key">{pending.recoveryKey}</code>
      <button type="button" className="secondary" onClick={() => void navigator.clipboard.writeText(pending.recoveryKey).catch(() => setError('คัดลอกไม่สำเร็จ กรุณาคัดลอกด้วยตนเอง'))}>คัดลอก Recovery Key</button>
      <label className="recovery-ack"><input type="checkbox" checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)}/> ฉันเก็บ Recovery Key ไว้แล้ว</label>
      <button type="button" className="primary" disabled={!acknowledged || busy} onClick={() => void finishBackup()}>บันทึกและเริ่มใช้งาน</button>
    </>}
    {phase !== 'backup' && <form className="vault-form" onSubmit={event => void submit(event)}>
      {phase === 'recover' && <label>Recovery Key<input value={recoveryInput} onChange={event => setRecoveryInput(event.target.value)} autoComplete="off" required/></label>}
      <label>{phase === 'unlock' ? 'รหัสลับเอกสาร' : 'รหัสลับใหม่ (อย่างน้อย 12 ตัวอักษร)'}<input type="password" value={passphrase} onChange={event => setPassphrase(event.target.value)} autoComplete={phase === 'unlock' ? 'current-password' : 'new-password'} required/></label>
      {phase !== 'unlock' && <label>ยืนยันรหัสลับ<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" required/></label>}
      <button className="primary" type="submit" disabled={busy}>{busy ? 'กำลังดำเนินการ…' : phase === 'unlock' ? 'ปลดล็อก' : phase === 'recover' ? 'กู้คืนและตั้งรหัสใหม่' : 'สร้าง Recovery Key'}</button>
    </form>}
    {phase === 'unlock' && <button className="vault-link" onClick={() => { setError(''); setPassphrase(''); setPhase('recover'); }}>ลืมรหัสลับ ใช้ Recovery Key</button>}
    {phase === 'recover' && <button className="vault-link" onClick={() => { setError(''); setRecoveryInput(''); setPhase('unlock'); }}>กลับไปใส่รหัสลับ</button>}
    {error && <p className="access-error" role="alert">{error}</p>}
    <button className="vault-link" onClick={() => void logout()}>ออกจากระบบ Google</button>
    </>}
  </div></main>;
}
