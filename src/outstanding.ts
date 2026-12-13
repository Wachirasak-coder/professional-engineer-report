import type { OutstandingReport, Profile, Work, Level } from './data';
import { STANDARD } from './data';
import { WORK_TYPES } from './work-types';
import { AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, HeightRule, PageNumber, Packer, Paragraph, Table, TableCell, TableOfContents, TableRow, TextRun, VerticalAlign, WidthType } from 'docx';
import { figureNumbers } from './figures';

export const OUTSTANDING_SECTIONS = [
  {key:'preface',title:'คำนำ',pages:1,guide:'อธิบายวัตถุประสงค์การยื่นระดับ ภาพรวมโครงการ และบทบาทส่วนตัว'},
  {key:'acknowledgements',title:'กิตติกรรมประกาศ',pages:1,guide:'ระบุผู้สนับสนุนข้อมูลหรือทีมงานตามความเหมาะสม (ไม่บังคับ)'},
  {key:'introduction',title:'บทนำ',pages:4,guide:'อธิบายลักษณะ ขนาด ความสำคัญ รายละเอียดโครงการ ตำแหน่ง อำนาจ หน้าที่ และการมีส่วนร่วมบริหารจัดการงานวิศวกรรม'},
  {key:'scope',title:'ลักษณะและขอบเขตของงานทางวิศวกรรมดีเด่น',pages:4,guide:'กำหนดขอบเขตปัญหา งาน เงื่อนไข และตัวแปรในระบบที่ใช้วิเคราะห์หาผลลัพธ์'},
  {key:'objectives',title:'วัตถุประสงค์',pages:2,guide:'กำหนดเป้าหมายความสำเร็จและตัวชี้วัดพร้อมหน่วย เช่น kW, kVA, %, บาท'},
  {key:'sources',title:'การสืบค้นทางเอกสารและข้อเท็จจริง',pages:4,guide:'อธิบายการวิเคราะห์และยืนยันปัญหา วิธีและผลการสืบค้นข้อมูลก่อนนำไปแก้ไข'},
  {key:'principles',title:'หลักการทางวิศวกรรม แนวทางการทำงาน และเลือกใช้วิธีการแก้ไขปัญหา',pages:8,guide:'อธิบายหลักการ วิธีการ ข้อกำหนด ขั้นตอน และการศึกษาเปรียบเทียบทางเลือกตามหลักวิชาการ'},
  {key:'implementation',title:'รายละเอียดการดำเนินงาน (หัวข้อย่อยเพิ่มเติม)',pages:5,guide:'ลำดับการทำงาน การประสานงาน การควบคุมคุณภาพ และการตัดสินใจด้วยตนเอง'},
  {key:'results',title:'ผลลัพธ์ของการแก้ไขปัญหาหรือการทำงานทางวิศวกรรม',pages:5,guide:'แจกแจงองค์ประกอบ เงื่อนไข ความสัมพันธ์เชิงคณิตศาสตร์ และผลการคำนวณพร้อมหน่วย'},
  {key:'impact',title:'การประเมินผลลัพธ์และผลกระทบของการแก้ไขปัญหา',pages:3,guide:'อธิบายกระบวนการประเมินภายใต้เงื่อนไข เปรียบเทียบเป้าหมาย และผลการตัดสินใจแก้ปัญหา'},
  {key:'conclusion',title:'บทสรุป',pages:2,guide:'สรุปองค์ความรู้ ผลสำเร็จ จุดเด่น อุปสรรค และการแก้ไขที่มีหลักฐานเชิงประจักษ์'},
  {key:'references',title:'เอกสารอ้างอิง',pages:1,guide:`ระบุชื่อ ปี ฉบับ และเลขข้อที่ใช้จริง เช่น ${STANDARD}`},
] as const;
export type OutstandingKey = typeof OUTSTANDING_SECTIONS[number]['key'];
export const SECTION_PROMPTS: Record<OutstandingKey, string[]> = {
  preface:['วัตถุประสงค์และระดับที่ขอเลื่อน','ภาพรวมผลงานและความสำคัญ','บทบาทและความสามารถที่แสดง'],
  acknowledgements:['ผู้สนับสนุนและการอนุเคราะห์ข้อมูล'],
  introduction:['ความเป็นมาและความสำคัญของโครงการ','ข้อมูลโครงการ สถานที่ ขนาด และระยะเวลา','ระบบไฟฟ้าและขอบเขตโครงการ','ตำแหน่ง อำนาจหน้าที่และการมีส่วนร่วมบริหาร'],
  scope:['สภาพปัญหาและสาเหตุเบื้องต้น','ขอบเขตงานที่รับผิดชอบ','เงื่อนไขและข้อจำกัด','ตัวแปรและข้อมูลที่ใช้วิเคราะห์'],
  objectives:['วัตถุประสงค์ของงาน','เป้าหมายเชิงปริมาณและเกณฑ์ยอมรับ','ขอบเขตการประเมินความสำเร็จ'],
  sources:['เอกสารและแหล่งข้อมูล','วิธีสำรวจ ตรวจสอบ และยืนยันปัญหา','ผลการสืบค้นและข้อมูลนำเข้า','ข้อสมมติและข้อจำกัดของข้อมูล'],
  principles:['หลักการและทฤษฎีที่ใช้','มาตรฐานและข้อกำหนดที่เกี่ยวข้อง','ทางเลือกและการเปรียบเทียบ','วิธีคำนวณ ตัวแปร และสมมติฐาน','เหตุผลในการเลือกแนวทาง'],
  implementation:['แผนงานและลำดับการดำเนินการ','บทบาทและงานที่ดำเนินการด้วยตนเอง','การประสานงานและการตัดสินใจ','การควบคุมคุณภาพและความปลอดภัย'],
  results:['องค์ประกอบและเงื่อนไขการคำนวณ','สูตร แทนค่า และผลลัพธ์พร้อมหน่วย','ผลการดำเนินงานและผลทดสอบ','หลักฐานและข้อจำกัดของผลลัพธ์'],
  impact:['วิธีประเมินและเกณฑ์เปรียบเทียบ','ผลเทียบกับเป้าหมาย','ผลกระทบต่อความปลอดภัย สังคม และสิ่งแวดล้อม','การตัดสินใจและแนวทางปรับปรุง'],
  conclusion:['สรุปองค์ความรู้และบทบาทวิศวกร','ผลสำเร็จและจุดเด่นที่มีหลักฐาน','ปัญหา อุปสรรค และวิธีแก้ไข','บทเรียนและข้อเสนอแนะ'],
  references:['มาตรฐานและข้อกำหนดที่ใช้','เอกสารโครงการ แบบ และแหล่งข้อมูล','หนังสือ คู่มือ และเอกสารวิชาการ'],
};
export const promptKey=(section:OutstandingKey,index:number)=>`${section}__${index}`;
export const createOutstanding = ():OutstandingReport => ({id:crypto.randomUUID(),workId:'',sections:{},evidence:'',checkedPageCount:0,updatedAt:new Date().toISOString()});
export const reportTextLength = (report:OutstandingReport) => Object.values(report.sections).reduce((sum,value)=>sum+(value||'').trim().length,0)+(report.evidence||'').trim().length;
export const completedSections = (report:OutstandingReport) => OUTSTANDING_SECTIONS.filter(section=>section.key==='acknowledgements'||(report.sections[section.key]||'').trim().length>=150||SECTION_PROMPTS[section.key].every((_,i)=>(report.sections[promptKey(section.key,i)]||'').trim().length>0)).length;

const run=(text:string,bold=false,size=32)=>new TextRun({text,font:'TH Sarabun New',size,bold});
const para=(text:string,bold=false)=>new Paragraph({spacing:{after:160},children:[run(text||'[กรอกข้อมูล]',bold)]});
// A dashed box about 8 cm tall marks where the applicant pastes the picture in Word, followed by its numbered caption.
const dashed={style:BorderStyle.DASHED,size:8,color:'7FA9A6'};
const figureBox=(number:number,caption:string)=>[
  new Table({width:{size:8765,type:WidthType.DXA},rows:[new TableRow({height:{value:4500,rule:HeightRule.ATLEAST},children:[new TableCell({verticalAlign:VerticalAlign.CENTER,borders:{top:dashed,bottom:dashed,left:dashed,right:dashed},children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:`[แทรกรูปที่ ${number} ตรงนี้ แล้วลบกรอบนี้ออก]`,font:'TH Sarabun New',size:28,color:'7FA9A6'})]})]})]})]}),
  new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120,after:240},children:[run(`รูปที่ ${number} `,true),run(caption.trim()||'[คำบรรยายรูป]')]}),
];
export async function exportOutstanding(report:OutstandingReport,work:Work|undefined,profile:Profile,level:Level,index:number){
  const project=work?.title||'ยังไม่ระบุชื่อโครงการ';
  const heading=(text:string)=>new Paragraph({heading:HeadingLevel.HEADING_1,pageBreakBefore:true,spacing:{after:260},children:[run(text,true,36)]});
  const numbers=figureNumbers(report);
  const children:(Paragraph|TableOfContents|Table)[]=[
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:2600,after:400},children:[run('รายงานผลงานวิศวกรรมดีเด่น',true,44)]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:400},children:[run(`ผลงานที่ ${index+1}: ${project}`,true,36)]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[run(`ประกอบการขอเลื่อนระดับ ${level}`,false,32)]}),
    ...(report.workType ? [new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[run(`ลักษณะงาน: ${WORK_TYPES.find(item=>item.id===report.workType)?.label||''}`,false,32)]})] : []),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[run(`ผู้เสนอ: ${profile.name||'[ชื่อ–นามสกุล]'}`,false,32)]}),
    new Paragraph({alignment:AlignmentType.CENTER,children:[run(`เลขใบอนุญาต: ${profile.license||'[เลขใบอนุญาต]'}`,false,32)]}),
  ];
  OUTSTANDING_SECTIONS.forEach((section)=>{
    if(section.key==='acknowledgements'&&!(report.sections.acknowledgements||'').trim()&&!SECTION_PROMPTS.acknowledgements.some((_,i)=>(report.sections[promptKey('acknowledgements',i)]||'').trim())) return;
    if(section.key==='introduction') {
      children.push(new Paragraph({pageBreakBefore:true,spacing:{after:260},children:[run('สารบัญ',true,36)]}));
      children.push(new TableOfContents('สารบัญ', {hyperlink:true,headingStyleRange:'1-2'}));
    }
    children.push(section.key==='implementation' ? new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:240,after:160},children:[run(section.title,true,32)]}) : heading(section.title));
    const content=(report.sections[section.key]||'').trim();
    if(section.key==='introduction') children.push(para(`โครงการ: ${project} | เจ้าของโครงการ: ${work?.client||'[กรอกข้อมูล]'} | สถานที่: ${work?.location||'[กรอกข้อมูล]'} | ช่วงเวลา: ${work?.period||'[กรอกข้อมูล]'}`));
    if(content) content.split(/\n\s*\n/).forEach(part=>children.push(para(part)));
    SECTION_PROMPTS[section.key].forEach((label,i)=>{
      const value=(report.sections[promptKey(section.key,i)]||'').trim();
      children.push(new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:200,after:120},children:[run(label,true,32)]}));
      if(value) value.split(/\n\s*\n/).forEach(part=>children.push(para(part)));
      else children.push(para(`[กรอกข้อมูล: ${label}]`));
    });
    (report.figures||[]).filter(figure=>figure.section===section.key).forEach(figure=>children.push(...figureBox(numbers.get(figure.id)||0,figure.caption)));
  });
  children.push(heading('ภาคผนวก: ทะเบียนหลักฐาน'));
  const evidence=(report.evidence||'').trim();
  if(evidence) evidence.split(/\n\s*\n/).forEach(part=>children.push(para(part)));
  else children.push(para('[กรอกรายการแบบ แผนผัง ผลทดสอบ ตารางคำนวณ ภาพถ่าย และเลขหน้าที่อ้างถึง]'));
  const header=new Header({children:[new Paragraph({alignment:AlignmentType.RIGHT,children:[run(`${project} • ${profile.license||'เลขใบอนุญาตยังไม่ระบุ'}`,false,22)]})]});
  const footer=new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[run('หน้า ',false,24),new TextRun({children:[PageNumber.CURRENT],font:'TH Sarabun New',size:24})]})]});
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1440,bottom:1440,left:1701,right:1440}}},headers:{default:header},footers:{default:footer},children}]});
  const blob=await Packer.toBlob(doc);const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=`รายงานผลงานดีเด่น-${index+1}-${profile.name||'ฉบับร่าง'}.docx`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
