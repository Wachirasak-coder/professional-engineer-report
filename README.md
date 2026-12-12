# วิศวกรพร้อม

เว็บแอปจัดทำประวัติ บัญชีผลงาน รายงานผลงานวิศวกรรมดีเด่น และคำแถลงความสามารถเพื่อเตรียมเอกสารเลื่อนระดับวิศวกรไฟฟ้า รองรับสามัญวิศวกร วุฒิวิศวกร และภาคีวิศวกรพิเศษ (ระดับหลังไม่มีคำแถลงความสามารถ)

รายงานผลงานดีเด่นรองรับ 2 ผลงาน แยกข้อมูลและสิทธิ์ตามบัญชี Google มีแนวทางการเขียนและส่งออก Word

## เริ่มพัฒนา

ใช้ Node.js 20.19+ หรือ 22.12+

```bash
npm ci
npm run dev
```

## ตั้งค่า Supabase และ Google Login

1. ใช้ Supabase project `engineer-logbook` ที่เชื่อมอยู่กับ Vercel แล้วเปิด Authentication → Providers → Google
2. ตั้งค่า Google OAuth Client ID/Secret ใน Supabase โดยใช้ callback URI ที่ Supabase แสดงในหน้า provider (รูปแบบ `https://<project-ref>.supabase.co/auth/v1/callback`) เพิ่ม callback นี้ใน Google Cloud OAuth client ด้วย
3. ใน Supabase Authentication → URL Configuration ให้ตั้ง Site URL เป็นเว็บไซต์ Vercel และเพิ่ม `https://professional-engineer-report.vercel.app/**` ใน Redirect URLs
4. รัน migration `supabase/migrations/202612120001_professional_reports.sql` และ `supabase/migrations/202612120002_professional_report_rpc_permissions.sql` ตามลำดับใน Supabase SQL Editor เพื่อสร้างตาราง, RLS และ RPC สำหรับสถิติ โดย RPC ของเว็บนี้ใช้ชื่อ `professional_report_*` เพื่อไม่ทับฟังก์ชันเดิมใน project ที่ใช้ร่วมกัน
5. ตรวจว่า `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` ใน Vercel ทุก environment มาจาก project `engineer-logbook` แล้ว redeploy
6. หลังบัญชีผู้ดูแลเข้าสู่ระบบครั้งแรก ให้ใช้ UUID ของผู้ใช้นั้นเพิ่มสิทธิ์ดูเฉพาะสถิติรวมผ่าน SQL:

```sql
insert into public.per_admins(user_id) values ('SUPABASE_AUTH_USER_UUID');
```

ห้ามนำ `service_role` key มาใส่ในเว็บหรือ `VITE_*` variables

## ข้อมูลและสิทธิ์

รายงานเก็บใน `per_reports` โดยใช้ UUID จาก Supabase Auth เป็นเจ้าของแถว และ RLS อนุญาตให้แต่ละบัญชีอ่านหรือแก้ไขแถวของตนเองเท่านั้น ตารางสถิติและรายชื่อผู้ดูแลไม่มีสิทธิ์อ่านโดยตรงจากไคลเอนต์ ส่วน RPC สำหรับสถิติผู้ดูแลคืนเฉพาะยอดรวม

เนื้อหารายงานเก็บเป็น JSON ปกติใน PostgreSQL โดย RLS จำกัดการเข้าถึงผ่านแอปตามผู้ใช้ เจ้าของ Supabase project หรือผู้มีสิทธิ์ฐานข้อมูลระดับสูงยังสามารถเข้าถึงข้อมูลในฐานข้อมูลได้

## Vercel

โปรเจกต์ใช้ Vite, build command `npm run build`, output `dist/` และ route `/admin` ถูก rewrite ไปยังแอป
