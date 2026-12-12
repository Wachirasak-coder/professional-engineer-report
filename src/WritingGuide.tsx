import type { OutstandingKey } from './outstanding';
import { writingGuides } from './report-writing';
import { workTypeExamples } from './work-type-examples';
import { WORK_TYPES, type WorkType } from './work-types';

export function WritingGuide({ chapter, workType, onInsert, canInsert = false }: { chapter: OutstandingKey | 'appendix'; workType?: WorkType; onInsert?: (text: string) => void; canInsert?: boolean }) {
  const guide = writingGuides[chapter];
  const typeLabel = WORK_TYPES.find(item => item.id === workType)?.label;

  return <details className="writing-guide">
    <summary>แนวทางเขียน ตัวอย่างประโยค รูป และตารางสำหรับ{guide.part}{typeLabel ? ` · ${typeLabel}` : ''}</summary>
    <p className="writing-guide-note">อ่านตัวอย่างเพื่อดูวิธีเรียบเรียง แล้วเปลี่ยนชื่อโครงการ ค่า หน่วย และเลขหลักฐานให้ตรงกับงานที่ทำจริง</p>
    <dl>
      <dt>ประเด็นที่ควรตอบ</dt><dd>{guide.question}</dd>
      <dt>ตัวอย่างการเขียน{typeLabel ? ` · ${typeLabel}` : ''}</dt><dd className="writing-example">{workType ? workTypeExamples[workType][chapter] : 'เลือกลักษณะงานด้านบนเพื่อดูตัวอย่างการเขียนที่ตรงกับบทบาทของคุณ'}</dd>
      {workType&&onInsert&&<dd className="writing-insert-actions"><button type="button" disabled={!canInsert} onClick={()=>onInsert(guide.sentence)}>แทรกโครงประโยค</button><button type="button" disabled={!canInsert} onClick={()=>onInsert(workTypeExamples[workType][chapter])}>แทรกตัวอย่างเพื่อปรับแก้</button><small>{canInsert?'แทรกในช่องที่เลือกอยู่ · แก้ข้อความในวงเล็บให้เป็นข้อมูลจริง':'คลิกช่องกรอกข้อความก่อน แล้วจึงแทรกตัวอย่าง'}</small></dd>}
      <dt>โครงประโยคสำหรับปรับใช้</dt><dd>{guide.sentence}</dd>
      <dt>รูปที่ช่วยอธิบาย</dt><dd>{guide.figure}</dd>
      <dt>ตารางที่แนะนำ</dt><dd>{guide.table}</dd>
    </dl>
  </details>;
}
