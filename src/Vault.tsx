import { useState } from 'react';
import { Check, Copy, KeyRound, LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { WrongSecretError } from './crypto';
import './vault.css';

const MIN_LENGTH = 8;

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof WrongSecretError) return error.message;
  return error instanceof Error ? error.message : fallback;
}

function PassphraseFields({ passphrase, setPassphrase, confirm, setConfirm }: { passphrase: string; setPassphrase: (v: string) => void; confirm: string; setConfirm: (v: string) => void }) {
  return <>
    <label className="vault-field"><span>รหัสผ่านเข้ารหัสเอกสาร</span><input type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)} placeholder={`อย่างน้อย ${MIN_LENGTH} ตัวอักษร`} autoFocus /></label>
    <label className="vault-field"><span>ยืนยันรหัสผ่าน</span><input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="พิมพ์ซ้ำอีกครั้ง" /></label>
  </>;
}

export function VaultGate({ hasEnvelope, onSetup, onUnlock, onRecover, onLogout }: {
  hasEnvelope: boolean;
  onSetup: (passphrase: string) => Promise<void>;
  onUnlock: (passphrase: string) => Promise<void>;
  onRecover: (recoveryKey: string, newPassphrase: string) => Promise<void>;
  onLogout: () => void;
}) {
  const [mode, setMode] = useState<'locked' | 'recovery'>('locked');
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submitSetup = async () => {
    if (passphrase.length < MIN_LENGTH) { setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_LENGTH} ตัวอักษร`); return; }
    if (passphrase !== confirm) { setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน'); return; }
    setBusy(true); setError('');
    try { await onSetup(passphrase); } catch (e) { setError(errorMessage(e, 'สร้างรหัสผ่านไม่สำเร็จ กรุณาลองใหม่')); } finally { setBusy(false); }
  };
  const submitUnlock = async () => {
    if (!passphrase) { setError('กรุณาป้อนรหัสผ่าน'); return; }
    setBusy(true); setError('');
    try { await onUnlock(passphrase); } catch (e) { setError(errorMessage(e, 'ปลดล็อกไม่สำเร็จ กรุณาลองใหม่')); } finally { setBusy(false); }
  };
  const submitRecover = async () => {
    if (!recoveryKey.trim()) { setError('กรุณาป้อน Recovery Key'); return; }
    if (passphrase.length < MIN_LENGTH) { setError(`ตั้งรหัสผ่านใหม่อย่างน้อย ${MIN_LENGTH} ตัวอักษร`); return; }
    if (passphrase !== confirm) { setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน'); return; }
    setBusy(true); setError('');
    try { await onRecover(recoveryKey, passphrase); } catch (e) { setError(errorMessage(e, 'กู้คืนไม่สำเร็จ กรุณาตรวจ Recovery Key')); } finally { setBusy(false); }
  };

  if (!hasEnvelope) {
    return <main className="access-page"><div className="access-card vault-card">
      <div className="kicker">เข้ารหัสเอกสารแบบ End-to-End</div>
      <h1><KeyRound size={22} /> ตั้งรหัสผ่านเข้ารหัสเอกสาร</h1>
      <p>เอกสารของคุณจะถูกเข้ารหัสในเครื่องก่อนส่งขึ้นคลาวด์ ผู้ดูแลระบบหรือเจ้าของโปรเจกต์ Firebase จะไม่สามารถอ่านเนื้อหาได้ หากลืมรหัสผ่านนี้ ต้องใช้ Recovery Key เพื่อกู้คืน (จะแสดงให้บันทึกในขั้นตอนถัดไป)</p>
      <PassphraseFields passphrase={passphrase} setPassphrase={setPassphrase} confirm={confirm} setConfirm={setConfirm} />
      {error && <p className="access-error" role="alert">{error}</p>}
      <button className="primary" disabled={busy} onClick={() => void submitSetup()}>{busy ? 'กำลังเข้ารหัส…' : 'สร้างรหัสผ่านและเริ่มใช้งาน'}</button>
      <button className="text-button vault-logout" onClick={onLogout}><LogOut size={15} /> ออกจากระบบ</button>
    </div></main>;
  }

  if (mode === 'recovery') {
    return <main className="access-page"><div className="access-card vault-card">
      <div className="kicker">กู้คืนด้วย Recovery Key</div>
      <h1><ShieldAlert size={22} /> กู้คืนเอกสารและตั้งรหัสผ่านใหม่</h1>
      <p>ป้อน Recovery Key ที่ได้รับตอนตั้งค่าครั้งแรก ระบบจะปลดล็อกเอกสารและให้คุณตั้งรหัสผ่านใหม่ทันที</p>
      <label className="vault-field"><span>Recovery Key</span><input value={recoveryKey} onChange={e => setRecoveryKey(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autoFocus /></label>
      <PassphraseFields passphrase={passphrase} setPassphrase={setPassphrase} confirm={confirm} setConfirm={setConfirm} />
      {error && <p className="access-error" role="alert">{error}</p>}
      <button className="primary" disabled={busy} onClick={() => void submitRecover()}>{busy ? 'กำลังกู้คืน…' : 'กู้คืนและตั้งรหัสผ่านใหม่'}</button>
      <button className="text-button" onClick={() => { setMode('locked'); setError(''); }}>กลับไปป้อนรหัสผ่านเดิม</button>
    </div></main>;
  }

  return <main className="access-page"><div className="access-card vault-card">
    <div className="kicker">เอกสารถูกเข้ารหัสไว้</div>
    <h1><KeyRound size={22} /> ป้อนรหัสผ่านเพื่อปลดล็อก</h1>
    <p>เอกสารของคุณเข้ารหัสด้วยรหัสผ่านนี้ ไม่มีใครอ่านเนื้อหาได้โดยไม่มีรหัสผ่านหรือ Recovery Key</p>
    <label className="vault-field"><span>รหัสผ่าน</span><input type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)} autoFocus /></label>
    {error && <p className="access-error" role="alert">{error}</p>}
    <button className="primary" disabled={busy} onClick={() => void submitUnlock()}>{busy ? 'กำลังปลดล็อก…' : 'ปลดล็อกเอกสาร'}</button>
    <button className="text-button" onClick={() => { setMode('recovery'); setError(''); setPassphrase(''); }}>ลืมรหัสผ่าน? ใช้ Recovery Key</button>
    <button className="text-button vault-logout" onClick={onLogout}><LogOut size={15} /> ออกจากระบบ</button>
  </div></main>;
}

export function VaultRecoveryKeyDisplay({ recoveryKey, onDone }: { recoveryKey: string; onDone: () => void }) {
  const [ack, setAck] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = () => { void navigator.clipboard.writeText(recoveryKey).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); };
  return <main className="access-page"><div className="access-card vault-card">
    <div className="kicker">บันทึกไว้ในที่ปลอดภัย</div>
    <h1><ShieldCheck size={22} /> Recovery Key ของคุณ</h1>
    <p>ใช้กู้คืนเอกสารหากลืมรหัสผ่าน <strong>ระบบจะแสดงเพียงครั้งเดียว</strong> และไม่มีวิธีเรียกดูภายหลัง กรุณาคัดลอกไปเก็บในที่ปลอดภัยก่อนดำเนินการต่อ</p>
    <div className="vault-recovery-key">
      <code>{recoveryKey}</code>
      <button className="icon-button" onClick={copy} aria-label="คัดลอก">{copied ? <Check size={18} /> : <Copy size={18} />}</button>
    </div>
    <label className="vault-ack"><input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} /> ฉันได้บันทึก Recovery Key นี้ไว้ในที่ปลอดภัยแล้ว</label>
    <button className="primary" disabled={!ack} onClick={onDone}>เริ่มใช้งาน</button>
  </div></main>;
}

export function VaultSettingsModal({ onClose, onChangePassphrase, onRegenerateRecovery }: {
  onClose: () => void;
  onChangePassphrase: (newPassphrase: string) => Promise<void>;
  onRegenerateRecovery: () => Promise<string>;
}) {
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [newRecoveryKey, setNewRecoveryKey] = useState<string | null>(null);

  const changePassphrase = async () => {
    if (passphrase.length < MIN_LENGTH) { setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_LENGTH} ตัวอักษร`); return; }
    if (passphrase !== confirm) { setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน'); return; }
    setBusy(true); setError('');
    try { await onChangePassphrase(passphrase); setDone('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว'); setPassphrase(''); setConfirm(''); } catch (e) { setError(errorMessage(e, 'เปลี่ยนรหัสผ่านไม่สำเร็จ')); } finally { setBusy(false); }
  };
  const regenerate = async () => {
    if (!window.confirm('Recovery Key เดิมจะใช้งานไม่ได้อีกต่อไป ต้องการสร้างใหม่หรือไม่?')) return;
    setBusy(true); setError('');
    try { setNewRecoveryKey(await onRegenerateRecovery()); } catch (e) { setError(errorMessage(e, 'สร้าง Recovery Key ใหม่ไม่สำเร็จ')); } finally { setBusy(false); }
  };

  if (newRecoveryKey) return <div className="modal-backdrop"><div className="work-modal vault-modal" onClick={e => e.stopPropagation()}>
    <div className="modal-head"><div><div className="kicker">บันทึกไว้ในที่ปลอดภัย</div><h2>Recovery Key ใหม่ของคุณ</h2></div></div>
    <div className="modal-body"><p>Recovery Key เดิมใช้งานไม่ได้แล้ว คัดลอกและบันทึกชุดใหม่นี้ไว้แทน แสดงเพียงครั้งเดียวเท่านั้น</p>
      <div className="vault-recovery-key"><code>{newRecoveryKey}</code></div>
    </div>
    <div className="modal-footer"><button className="primary" onClick={onClose}>บันทึกแล้ว ปิดหน้าต่าง</button></div>
  </div></div>;

  return <div className="modal-backdrop" onClick={onClose}><div className="work-modal vault-modal" onClick={e => e.stopPropagation()}>
    <div className="modal-head"><div><div className="kicker">ความปลอดภัยของเอกสาร</div><h2>จัดการการเข้ารหัส</h2></div><button className="icon-button" onClick={onClose} aria-label="ปิด"><X size={22} /></button></div>
    <div className="modal-body">
      <div className="vault-settings-section">
        <h3>เปลี่ยนรหัสผ่าน</h3>
        <PassphraseFields passphrase={passphrase} setPassphrase={setPassphrase} confirm={confirm} setConfirm={setConfirm} />
        <button className="secondary" disabled={busy} onClick={() => void changePassphrase()}>เปลี่ยนรหัสผ่าน</button>
      </div>
      <div className="vault-settings-section">
        <h3>Recovery Key</h3>
        <p>หากทำ Recovery Key เดิมหาย สร้างชุดใหม่ได้ที่นี่ (ชุดเดิมจะใช้ไม่ได้ทันที)</p>
        <button className="secondary" disabled={busy} onClick={() => void regenerate()}>สร้าง Recovery Key ใหม่</button>
      </div>
      {error && <p className="access-error" role="alert">{error}</p>}
      {done && <p className="vault-success"><Check size={16} /> {done}</p>}
    </div>
  </div></div>;
}
