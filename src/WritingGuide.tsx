import { useState } from 'react';
import type { OutstandingKey } from './outstanding';
import { writingGuides } from './report-writing';

export function WritingGuide({ chapter }: { chapter: OutstandingKey | 'appendix' }) {
  const guide = writingGuides[chapter];
  const [copyStatus, setCopyStatus] = useState('');
  const prompt = [
    'ช่วยเรียบเรียงรายงานผลงานวิศวกรรมดีเด่นภาษาไทยสำหรับ ' + guide.part,
    guide.question,
    'ข้อมูลจากโครงการของข้าพเจ้า [ระบุบทบาท ข้อเท็จจริง วิธีตัดสินใจ และผลพร้อมหน่วย]',
    'หลักฐาน [ระบุเลขแบบ ใบทดสอบ วันที่ หรือเลขหน้าที่ตรวจสอบได้]',
    'เขียนเป็นย่อหน้าโดยใช้คำว่า “ข้าพเจ้า” เมื่อกล่าวถึงงานที่ทำเอง แยกค่าคำนวณกับค่าที่วัดจริง และผูกข้อสรุปกับหลักฐาน หากขาดข้อมูลให้ระบุ [ต้องเติม…]',
    'เสนอคำบรรยายรูปที่สื่อประเด็นนี้ตามข้อมูลที่ให้ — ' + guide.figure,
    'เสนอหัวคอลัมน์ตามหัวข้อนี้ และเว้นช่องข้อมูลที่ยังไม่มี — ' + guide.table,
    'โครงประโยคสำหรับเริ่มเขียน — ' + guide.sentence,
  ].join('\n\n');

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyStatus('คัดลอกแล้ว');
    } catch {
      setCopyStatus('เลือกข้อความในช่องด้านบนแล้วกดคัดลอก');
    }
  }

  return <details className="writing-guide">
    <summary>แนวทางเขียน รูป ตาราง และ Prompt สำหรับ{guide.part}</summary>
    <dl>
      <dt>ประเด็นที่ควรตอบ</dt><dd>{guide.question}</dd>
      <dt>รูปที่ช่วยอธิบาย</dt><dd>{guide.figure}</dd>
      <dt>ตารางที่แนะนำ</dt><dd>{guide.table}</dd>
      <dt>รูปประโยค</dt><dd>{guide.sentence}</dd>
    </dl>
    <label>Prompt สำหรับช่วยร่าง เติมข้อมูลในวงเล็บก่อนใช้
      <textarea readOnly value={prompt} rows={5} />
    </label>
    <button type="button" className="secondary" onClick={copyPrompt}>คัดลอก Prompt</button>
    <span role="status">{copyStatus}</span>
  </details>;
}
