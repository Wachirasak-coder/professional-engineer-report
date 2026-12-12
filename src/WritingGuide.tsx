import type { OutstandingKey } from './outstanding';
import { writingGuides } from './report-writing';

export function WritingGuide({ chapter }: { chapter: OutstandingKey | 'appendix' }) {
  const guide = writingGuides[chapter];

  return <details className="writing-guide">
    <summary>แนวทางเขียน ตัวอย่างประโยค รูป และตารางสำหรับ{guide.part}</summary>
    <p className="writing-guide-note">อ่านตัวอย่างเพื่อดูวิธีเรียบเรียง แล้วเปลี่ยนชื่อโครงการ ค่า หน่วย และเลขหลักฐานให้ตรงกับงานที่ทำจริง</p>
    <dl>
      <dt>ประเด็นที่ควรตอบ</dt><dd>{guide.question}</dd>
      <dt>ตัวอย่างการเขียน</dt><dd className="writing-example">{guide.example}</dd>
      <dt>โครงประโยคสำหรับปรับใช้</dt><dd>{guide.sentence}</dd>
      <dt>รูปที่ช่วยอธิบาย</dt><dd>{guide.figure}</dd>
      <dt>ตารางที่แนะนำ</dt><dd>{guide.table}</dd>
    </dl>
  </details>;
}
