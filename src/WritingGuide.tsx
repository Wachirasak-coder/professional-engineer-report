import type { OutstandingKey } from './outstanding';
import { writingGuides } from './report-writing';
import { workTypeExamples } from './work-type-examples';
import { WORK_TYPES, type WorkType } from './work-types';

export function WritingGuide({ chapter, workType }: { chapter: OutstandingKey | 'appendix'; workType?: WorkType }) {
  const guide = writingGuides[chapter];
  const typeLabel = WORK_TYPES.find(item => item.id === workType)?.label;

  return <details className="writing-guide">
    <summary>แนวทางเขียน ตัวอย่างประโยค รูป และตารางสำหรับ{guide.part}{typeLabel ? ` · ${typeLabel}` : ''}</summary>
    <p className="writing-guide-note">อ่านตัวอย่างเพื่อดูวิธีเรียบเรียง แล้วเปลี่ยนชื่อโครงการ ค่า หน่วย และเลขหลักฐานให้ตรงกับงานที่ทำจริง</p>
    <dl>
      <dt>ประเด็นที่ควรตอบ</dt><dd>{guide.question}</dd>
      <dt>ตัวอย่างการเขียน{typeLabel ? ` · ${typeLabel}` : ''}</dt><dd className="writing-example">{workType ? workTypeExamples[workType][chapter] : 'เลือกลักษณะงานด้านบนเพื่อดูตัวอย่างการเขียนที่ตรงกับบทบาทของคุณ'}</dd>
      <dt>โครงประโยคสำหรับปรับใช้</dt><dd>{guide.sentence}</dd>
      <dt>รูปที่ช่วยอธิบาย</dt><dd>{guide.figure}</dd>
      <dt>ตารางที่แนะนำ</dt><dd>{guide.table}</dd>
    </dl>
  </details>;
}
