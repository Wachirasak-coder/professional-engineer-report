import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { getAdminStats, logout } from './firebase';
import './access.css';

export function AdminPage({ user }: { user: User }) {
  const [stats, setStats] = useState<{ users: number; exports: number } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAdminStats()
      .then(result => { if (active) setStats(result); })
      .catch(() => { if (active) setError('ไม่มีสิทธิ์ดูหน้านี้ หรือยังไม่ได้ติดตั้งระบบสถิติ'); });
    return () => { active = false; };
  }, [user.uid]);

  return <main className="access-page">
    <div className="access-card admin-card">
      <div className="kicker">ELECTRICALENGINEERNO.1</div>
      <h1>สถิติผู้ดูแล</h1>
      <p>แสดงเฉพาะจำนวนรวม ไม่มีชื่อผู้ใช้หรือเนื้อหาเอกสาร</p>
      {error && <p className="access-error" role="alert">{error}</p>}
      {!error && !stats && <p>กำลังโหลดสถิติ…</p>}
      {stats && <div className="admin-stats">
        <div><span>จำนวนผู้ใช้</span><strong>{stats.users.toLocaleString('th-TH')}</strong></div>
        <div><span>จำนวนครั้งที่กด Export</span><strong>{stats.exports.toLocaleString('th-TH')}</strong></div>
      </div>}
      <button className="secondary" onClick={() => void logout()}>ออกจากระบบ</button>
    </div>
  </main>;
}
