import type { OutstandingReport, Profile, Work, Level } from './data';
import { STANDARD } from './data';
import { AlignmentType, Document, Footer, Header, HeadingLevel, PageNumber, Packer, Paragraph, TextRun } from 'docx';

export const OUTSTANDING_SECTIONS = [
  {key:'preface',title:'คำนำ',pages:1,guide:'อธิบายวัตถุประสงค์การยื่นระดับ ภาพรวมโครงการ และบทบาทส่วนตัว'},
  {key:'acknowledgements',title:'กิตติกรรมประกาศ',pages:1,guide:'ระบุผู้สนับสนุนข้อมูลหรือทีมงานตามความเหมาะสม (ไม่บังคับ)'},
  {key:'introduction',title:'บทนำและข้อมูลโครงการ',pages:4,guide:'ชื่อโครงการ สถานที่ ขนาด มูลค่า ระยะเวลา ตำแหน่ง และอำนาจหน้าที่'},
  {key:'scope',title:'ลักษณะและขอบเขตงานวิศวกรรม',pages:4,guide:'ระบุระบบไฟฟ้า ขอบเขต ปัญหา ข้อจำกัด และตัวแปรที่ใช้วิเคราะห์'},
  {key:'objectives',title:'วัตถุประสงค์และเกณฑ์ความสำเร็จ',pages:2,guide:'กำหนดเป้าหมายและตัวชี้วัดพร้อมหน่วย เช่น kW, kVA, %, บาท'},
  {key:'sources',title:'เอกสารและข้อเท็จจริง',pages:4,guide:'ระบุแหล่งข้อมูล แบบ แผนผัง ข้อมูลวัด และการตรวจสอบความถูกต้อง'},
  {key:'principles',title:'หลักการทางวิศวกรรมและทางเลือก',pages:8,guide:'อธิบายวิธีคำนวณ สมมติฐาน มาตรฐาน ทางเลือกอย่างน้อยสองแบบ และเหตุผลที่เลือก'},
  {key:'implementation',title:'การดำเนินงานและบทบาทของผู้เสนอ',pages:5,guide:'ลำดับการทำงาน การประสานงาน การควบคุมคุณภาพ และการตัดสินใจด้วยตนเอง'},
  {key:'results',title:'ผลลัพธ์ทางวิศวกรรม',pages:5,guide:'แสดงค่าเริ่มต้น วิธีคำนวณ ผลลัพธ์ หน่วย และเอกสารหลักฐานที่ตรวจสอบได้'},
  {key:'impact',title:'การประเมินผลและผลกระทบ',pages:3,guide:'เทียบผลจริงกับเป้าหมาย วิเคราะห์ความปลอดภัย ต้นทุน พลังงาน สังคม สิ่งแวดล้อม'},
  {key:'conclusion',title:'บทสรุปและบทเรียน',pages:2,guide:'สรุปความสำเร็จ ปัญหาที่แก้ไข ความรับผิดชอบ และบทเรียนวิชาชีพ'},
  {key:'references',title:'เอกสารอ้างอิง',pages:1,guide:`ระบุชื่อ ปี ฉบับ และเลขข้อที่ใช้จริง เช่น ${STANDARD}`},
] as const;
export type OutstandingKey = typeof OUTSTANDING_SECTIONS[number]['key'];
export const createOutstanding = ():OutstandingReport => ({id:crypto.randomUUID(),workId:'',sections:{},evidence:'',checkedPageCount:0,updatedAt:new Date().toISOString()});
export const reportTextLength = (report:OutstandingReport) => OUTSTANDING_SECTIONS.reduce((sum,section)=>sum+(report.sections[section.key]||'').trim().length,0)+(report.evidence||'').trim().length;
export const completedSections = (report:OutstandingReport) => OUTSTANDING_SECTIONS.filter(section=>(report.sections[section.key]||'').trim().length>=150).length;

const run=(text:string,bold=false,size=32)=>new TextRun({text,font:'TH Sarabun New',size,bold});
const para=(text:string,bold=false)=>new Paragraph({spacing:{after:160},children:[run(text||'[กรอกข้อมูล]',bold)]});
export async function exportOutstanding(report:OutstandingReport,work:Work|undefined,profile:Profile,level:Level,index:number){
  const project=work?.title||'ยังไม่ระบุชื่อโครงการ';
  const heading=(text:string)=>new Paragraph({heading:HeadingLevel.HEADING_1,pageBreakBefore:true,spacing:{after:260},children:[run(text,true,36)]});
  const children:Paragraph[]=[
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:2600,after:400},children:[run('รายงานผลงานวิศวกรรมดีเด่น',true,44)]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:400},children:[run(`ผลงานที่ ${index+1}: ${project}`,true,36)]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[run(`ประกอบการขอเลื่อนระดับ ${level}`,false,32)]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[run(`ผู้เสนอ: ${profile.name||'[ชื่อ–นามสกุล]'}`,false,32)]}),
    new Paragraph({alignment:AlignmentType.CENTER,children:[run(`เลขใบอนุญาต: ${profile.license||'[เลขใบอนุญาต]'}`,false,32)]}),
    heading('ข้อมูลเอกสารและสถานะ'),
    para(`โครงการ: ${project}`),para(`เจ้าของโครงการ: ${work?.client||'[กรอกข้อมูล]'}`),para(`สถานที่: ${work?.location||'[กรอกข้อมูล]'}`),para(`ช่วงเวลา: ${work?.period||'[กรอกข้อมูล]'}`),para(`บทบาท: ${work?.role||'[กรอกข้อมูล]'}`),
    para('สถานะ: ฉบับร่างสำหรับตรวจทาน — โปรดตรวจหลักฐาน ตัวเลข มาตรฐาน และข้อกำหนดล่าสุดก่อนยื่น'),
    heading('สารบัญ'),
    ...OUTSTANDING_SECTIONS.map((section,i)=>para(`${i+1}. ${section.title}`)),
  ];
  OUTSTANDING_SECTIONS.forEach((section,i)=>{
    children.push(heading(`${i+1}. ${section.title}`));
    const content=(report.sections[section.key]||'').trim();
    if(content) content.split(/\n\s*\n/).forEach(part=>children.push(para(part)));
    else children.push(para(`[กรอกข้อมูล: ${section.guide}]`));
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
