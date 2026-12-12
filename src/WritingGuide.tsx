import { useState } from 'react';
import type { OutstandingKey } from './outstanding';
import { writingGuides } from './report-writing';
import { workTypeExamples } from './work-type-examples';
import { WORK_TYPES, type WorkType } from './work-types';

type GuideTab = 'guide' | 'sentences' | 'visuals';

export function WritingGuide({ chapter, workType, onInsert, canInsert = false }: { chapter: OutstandingKey | 'appendix'; workType?: WorkType; onInsert?: (text: string) => void; canInsert?: boolean }) {
  const [tab, setTab] = useState<GuideTab>('sentences');
  const guide = writingGuides[chapter];
  const typeLabel = WORK_TYPES.find(item => item.id === workType)?.label;
  const examples = [
    { title: 'โครงประโยคเติมข้อมูลจริง', text: guide.sentence },
    ...(workType ? [{ title: `ตัวอย่าง${typeLabel}`, text: workTypeExamples[workType][chapter] }] : []),
  ];

  return <aside className="writing-guide panel" aria-label="แนวทางและตัวอย่างการเขียน">
    <div className="writing-guide-tabs" role="tablist" aria-label="เนื้อหาแนะนำการเขียน">
      <button type="button" role="tab" aria-selected={tab==='guide'} className={tab==='guide'?'active':''} onClick={()=>setTab('guide')}>แนวทาง</button>
      <button type="button" role="tab" aria-selected={tab==='sentences'} className={tab==='sentences'?'active':''} onClick={()=>setTab('sentences')}>รูปประโยค</button>
      <button type="button" role="tab" aria-selected={tab==='visuals'} className={tab==='visuals'?'active':''} onClick={()=>setTab('visuals')}>รูป/ตารางที่ควรใส่</button>
    </div>
    {tab==='guide'&&<section className="writing-guide-content" role="tabpanel"><p className="writing-guide-note">{guide.part}{typeLabel?` · ${typeLabel}`:''}</p><h3>ประเด็นที่ควรตอบ</h3><p>{guide.question}</p><p className="writing-guide-note">เขียนจากงานจริง ระบุบทบาทของท่าน ตัวเลขพร้อมหน่วย และหลักฐานที่ตรวจสอบได้</p></section>}
    {tab==='sentences'&&<section className="writing-guide-content" role="tabpanel"><p className="writing-guide-note">ตัวอย่างสำหรับ{guide.part}{typeLabel?` · ${typeLabel}`:''} แทนข้อความในวงเล็บด้วยข้อมูลจริง</p>{examples.map((example,index)=><article className="writing-example-card" key={`${chapter}-${index}`}><p>{example.text}</p><button type="button" disabled={!canInsert||!onInsert} onClick={()=>onInsert?.(example.text)}>แทรกที่เคอร์เซอร์</button></article>)}<small className="writing-guide-hint">{canInsert?'แทรกข้อความในช่องที่กำลังเลือกอยู่':'คลิกช่องเขียนรายงานก่อน แล้วเลือกแทรกที่เคอร์เซอร์'}</small></section>}
    {tab==='visuals'&&<section className="writing-guide-content" role="tabpanel"><h3>รูปที่ช่วยอธิบาย</h3><p>{guide.figure}</p><h3>ตารางที่แนะนำ</h3><p>{guide.table}</p><p className="writing-guide-note">กำกับชื่อรูป/ตาราง หน่วย วันที่ และแหล่งข้อมูลทุกครั้ง</p></section>}
  </aside>;
}
