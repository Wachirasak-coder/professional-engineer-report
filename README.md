# วิศวกรพร้อม

เว็บแอปจัดทำประวัติ บัญชีผลงาน และคำแถลงความสามารถเพื่อเตรียมเอกสารเลื่อนระดับวิศวกรไฟฟ้า รองรับสามัญวิศวกร วุฒิวิศวกร และภาคีวิศวกรพิเศษ (ระดับหลังไม่มีคำแถลงความสามารถ)

## เริ่มใช้งาน

ใช้ Node.js 20.19+ หรือ 22.12+

```bash
npm ci
npm run dev
```

เปิด `http://localhost:5173` แล้วกรอกข้อมูล ระบบจะบันทึกฉบับร่างในเบราว์เซอร์โดยอัตโนมัติ ใช้ `npm run build` เพื่อตรวจ TypeScript และสร้างไฟล์สำหรับเผยแพร่ใน `dist/`

## Google Login และฐานข้อมูล

แอปเตรียมการเชื่อมต่อ Firebase Authentication (Google provider) และ Cloud Firestore ไว้แล้ว หากใช้บริการฐานข้อมูลเดิมที่ต่างจาก Firebase ต้องปรับ adapter ใน `src/firebase.ts` หลังทราบรายละเอียดการเชื่อมต่อ

1. สร้าง Firebase Web App และเปิด Google provider ใน Authentication
2. สร้าง Firestore Database และใช้กฎใน `firestore.rules` เพื่อให้ผู้ใช้เข้าถึงเอกสารตนเองเท่านั้น
3. คัดลอก `.env.example` เป็น `.env.local` และใส่ค่า Web App config ทั้งสี่ตัว (`VITE_FIREBASE_*`)
4. เพิ่มโดเมนของเว็บไซต์ใน Firebase Authentication → Authorized domains
5. กำหนดค่าตัวแปรเดียวกันใน Vercel ก่อน deploy

ค่า `VITE_*` เป็น public web configuration; อย่าใส่ Firebase Admin key หรือรหัสลับใน client app หากยังไม่ตั้งค่า แอปยังใช้ local draft และ Word export ได้ แต่จะไม่แสดงปุ่ม Google Login

## การเผยแพร่บน Vercel

เชื่อม repository นี้กับ Vercel โดยตั้งชื่อโปรเจกต์ `professional-engineer-report` ค่า Framework Preset, Build Command และ Output Directory กำหนดไว้ใน `vercel.json` แล้ว จากนั้นเพิ่มตัวแปร Firebase ตามขั้นตอนข้างต้นก่อนเผยแพร่ Google Login และเพิ่มโดเมน Vercel ที่ได้ใน Firebase Authentication → Authorized domains

## การตรวจทานเอกสาร

บัญชีผลงานแสดงจำนวนรายการที่มีชื่อโครงการ บทบาท และรายละเอียดงานครบ เทียบกับเป้าหมายขั้นต่ำ 10 งาน Word export อนุญาตดาวน์โหลดฉบับร่างแม้ข้อมูลยังไม่ครบ เพื่อให้แก้ไขต่อได้ ตรวจแบบฟอร์มและข้อกำหนดล่าสุดจากสภาวิศวกรก่อนยื่นจริง ฟอนต์เอกสาร Word ระบุ `TH Sarabun New` ซึ่งต้องมีในเครื่องที่เปิดเอกสาร
