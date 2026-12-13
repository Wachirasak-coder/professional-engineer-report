import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, BriefcaseBusiness, Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, Download, FileText, GraduationCap, LayoutDashboard, LogIn, LogOut, Menu, Plus, Save, ShieldCheck, Sparkles, Trash2, UserRound, X } from 'lucide-react';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableCell, TableRow, WidthType } from 'docx';
import { cloudEnabled, deleteMyData, getCloudVersion, loadCloud, login, logout, overwriteCloud, recordExport, registerUser, saveCloud, SaveConflictError, watchUser, type AppUser } from './supabase';
import { emptyReport, emptyWork, LEVELS, requiresStatement, type Level, type Profile, type Report, type Work } from './data';
import { OutstandingPage } from './OutstandingPage';
import { completedSections } from './outstanding';
import { AdminPage } from './AdminPage';
import './access.css';

type Page = 'overview' | 'profile' | 'works' | 'outstanding' | 'statement' | 'export';
const STORAGE = 'professional-engineer-report:v1';
const demoMode = import.meta.env.DEV && !cloudEnabled;
const adminRoute = /^\/admin\/?$/.test(window.location.pathname);
const PRIVACY_TEXT = 'เว็บนี้เก็บข้อมูลที่คุณกรอก เช่น ชื่อ เลขใบอนุญาต เบอร์โทร และรายละเอียดผลงาน ไว้ในฐานข้อมูลบนคลาวด์ ผู้ใช้คนอื่นมองไม่เห็นเอกสารของคุณ แต่ผู้ดูแลเว็บไซต์ (เพจ ElectricalEngineerNo.1) เข้าถึงฐานข้อมูลได้ จึงไม่ควรกรอกข้อมูลลับของบริษัท และคุณลบข้อมูลทั้งหมดของตัวเองได้ทุกเมื่อในหน้าส่งออกเอกสาร';
const normalizeReport = (saved: Report): Report => ({...saved,histories:saved.histories||[],outstandingReports:saved.outstandingReports||[]});
const guides: Record<keyof Profile,string> = {
  name:'กรอกชื่อและนามสกุลตามใบอนุญาตประกอบวิชาชีพ', license:'ระบุเลขทะเบียนใบอนุญาตและระดับปัจจุบัน', education:'ระบุวุฒิ สาขา สถาบัน และปีที่สำเร็จการศึกษา', organization:'ชื่อหน่วยงานหรือบริษัทปัจจุบัน', position:'ตำแหน่งและขอบเขตความรับผิดชอบ', experience:'สรุประยะเวลาและลักษณะงานวิศวกรรมไฟฟ้าที่รับผิดชอบ', email:'อีเมลที่ติดต่อได้', phone:'หมายเลขโทรศัพท์ที่ติดต่อได้'
};
const profileLabels: Record<keyof Profile,string> = {name:'ชื่อ–นามสกุล',license:'เลขใบอนุญาต / ระดับปัจจุบัน',education:'ประวัติการศึกษา',organization:'หน่วยงาน',position:'ตำแหน่ง',experience:'ประสบการณ์วิชาชีพ',email:'อีเมล',phone:'โทรศัพท์'};
const workLabels: Record<keyof Omit<Work,'id'>,string> = {title:'ชื่อโครงการ / ผลงาน',client:'เจ้าของโครงการ',location:'สถานที่',period:'ช่วงเวลาดำเนินงาน',role:'บทบาทและความรับผิดชอบ',scope:'รายละเอียดงานวิศวกรรมไฟฟ้า',standard:'มาตรฐานที่ใช้',outcome:'ผลลัพธ์และคุณค่าของงาน',verifier:'ผู้รับรองผลงาน'};
const workGuides: Partial<Record<keyof Work,string>> = {title:'ตั้งชื่อให้ระบุงานและระบบไฟฟ้าชัดเจน',period:'เช่น ม.ค. 2564 – ธ.ค. 2565',role:'อธิบายว่าท่านออกแบบ ตรวจสอบ ควบคุม หรือรับผิดชอบส่วนใด',scope:'ระบุขนาดระบบ อุปกรณ์หลัก วิธีคำนวณ และการตัดสินใจทางวิศวกรรม',outcome:'สรุปผลที่ตรวจสอบได้ เช่น ความปลอดภัย ความเชื่อถือได้ หรือการประหยัดพลังงาน'};
const navigation: {id:Page; label:string; icon:typeof LayoutDashboard}[] = [
  {id:'overview',label:'ภาพรวม',icon:LayoutDashboard},{id:'profile',label:'ประวัติ',icon:UserRound},{id:'works',label:'บัญชีผลงาน',icon:BriefcaseBusiness},{id:'outstanding',label:'รายงานผลงานดีเด่น',icon:FileText},{id:'statement',label:'คำแถลงความสามารถ',icon:ClipboardList},{id:'export',label:'ส่งออกเอกสาร',icon:Download}
];
function readLocal(): Report { try { const saved = localStorage.getItem(STORAGE); if (saved) { const parsed = JSON.parse(saved) as Report; if (parsed.profile && Array.isArray(parsed.works)) return {...parsed,histories:parsed.histories||[],outstandingReports:parsed.outstandingReports||[]}; } } catch { /* start fresh */ } return emptyReport(); }
function Field({label,guide,value,onChange,multiline=false,placeholder=''}:{label:string;guide?:string;value:string;onChange:(value:string)=>void;multiline?:boolean;placeholder?:string}) { return <label className="field"><span className="field-label">{label}</span>{multiline?<textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={4}/>:<input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>} {guide&&<span className="field-guide"><CircleHelp size={14}/>{guide}</span>}</label>; }
function docParagraph(text:string, options: {heading?:boolean; bold?:boolean}={}) { return new Paragraph({ heading:options.heading?HeadingLevel.HEADING_2:undefined, spacing:{after:180}, children:[new TextRun({text:text||'—',font:'TH Sarabun New',size:32,bold:options.bold})] }); }
async function exportWord(report:Report, section:'profile'|'works'|'statement'|'all') {
  const children: (Paragraph|Table)[] = [new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[new TextRun({text:`เอกสารประกอบการขอเลื่อนระดับ ${report.level}`,font:'TH Sarabun New',size:40,bold:true})]})];
  if(section==='profile'||section==='all') {children.push(docParagraph('ประวัติผู้ขอเลื่อนระดับ',{heading:true})); for(const key of Object.keys(profileLabels) as (keyof Profile)[]) children.push(docParagraph(`${profileLabels[key]}: ${report.profile[key]}`)); if(report.histories?.length){children.push(docParagraph('ประวัติการทำงานและประสบการณ์เพิ่มเติม',{heading:true}));report.histories.forEach((h,i)=>children.push(docParagraph(`${i+1}. ${h.title} (${h.period}) — ${h.details}`)));}}
  if(section==='works'||section==='all') {children.push(docParagraph('บัญชีผลงาน',{heading:true})); report.works.forEach((work,i)=>{children.push(docParagraph(`ผลงานที่ ${i+1}: ${work.title||'ยังไม่ระบุชื่อ'}`,{bold:true})); const rows=(Object.keys(workLabels) as (keyof Omit<Work,'id'>)[]).map(key=>new TableRow({children:[new TableCell({children:[docParagraph(workLabels[key])],width:{size:2600,type:WidthType.DXA}}),new TableCell({children:[docParagraph(work[key])],width:{size:6900,type:WidthType.DXA}})]}));children.push(new Table({rows,width:{size:9500,type:WidthType.DXA}}));children.push(docParagraph(''));});}
  if(requiresStatement(report.level)&&(section==='statement'||section==='all')) {children.push(docParagraph('คำแถลงความสามารถ',{heading:true}),docParagraph(report.statement));}
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1134,bottom:1134,left:1134,right:1134}}},children}]});
  const blob=await Packer.toBlob(doc); const url=URL.createObjectURL(blob); const a=document.createElement('a');a.href=url;a.download=`${section==='all'?'เอกสารเลื่อนระดับ':section==='works'?'บัญชีผลงาน':section==='profile'?'ประวัติ':'คำแถลงความสามารถ'}-${report.profile.name||'ฉบับร่าง'}.docx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function App() {
  const [report,setReport]=useState<Report>(()=>demoMode?readLocal():emptyReport()); const [page,setPage]=useState<Page>('overview'); const [selectedWork,setSelectedWork]=useState<string|null>(null); const [user,setUser]=useState<AppUser|null>(null); const [authReady,setAuthReady]=useState(!cloudEnabled); const [cloudLoaded,setCloudLoaded]=useState(false); const [status,setStatus]=useState(demoMode?'โหมดทดสอบในเครื่อง':'กำลังตรวจสอบบัญชี'); const [menuOpen,setMenuOpen]=useState(false);
  const [conflict,setConflict]=useState(false); const [busy,setBusy]=useState(false);
  const baseVersion=useRef<string|null>(null); const loadedUid=useRef<string|null>(null); const skipNextSave=useRef(false); const conflictRef=useRef(false); const savesBlocked=useRef(false); const saveChain=useRef<Promise<void>>(Promise.resolve());
  const markConflict=(value:boolean)=>{conflictRef.current=value;setConflict(value);};
  const applyLoaded=(saved:{report:Report;updatedAt:string}|null)=>{baseVersion.current=saved?.updatedAt??null;skipNextSave.current=true;markConflict(false);setReport(saved?normalizeReport(saved.report):emptyReport());};
  const update=(patch:Partial<Report>)=>setReport(prev=>({...prev,...patch,updatedAt:new Date().toISOString()}));
  useEffect(()=>{if(demoMode)localStorage.setItem(STORAGE,JSON.stringify(report));},[report]);
  useEffect(()=>{
    if(!cloudEnabled)return;
    let generation=0;
    const unsubscribe=watchUser(async next=>{
      if(next&&next.uid===loadedUid.current){setUser(next);return;}
      loadedUid.current=null;
      const request=++generation;
      setCloudLoaded(false);
      setReport(emptyReport());
      setUser(next);
      setAuthReady(true);
      if(!next){setStatus('เข้าสู่ระบบด้วย Google เพื่อใช้งาน');return;}
      void registerUser().catch(()=>{});
      if(adminRoute)return;
      setStatus('กำลังโหลดเอกสารของคุณ');
      try{
        const saved=await loadCloud(next.uid);
        if(request!==generation)return;
        savesBlocked.current=false;
        applyLoaded(saved);
        loadedUid.current=next.uid;
        setCloudLoaded(true);
        setStatus('เชื่อมต่อบัญชีแล้ว');
      }catch{
        if(request===generation)setStatus('โหลดเอกสารไม่สำเร็จ กรุณาลองใหม่');
      }
    });
    return()=>{generation++;unsubscribe();};
  },[]);
  useEffect(()=>{
    if(!user||!cloudLoaded||adminRoute)return;
    if(skipNextSave.current){skipNextSave.current=false;return;}
    if(conflict)return;
    const uid=user.uid;
    const snapshot=report;
    const timer=setTimeout(()=>{
      saveChain.current=saveChain.current.then(async()=>{
        if(conflictRef.current||savesBlocked.current)return;
        try{
          baseVersion.current=await saveCloud(uid,snapshot,baseVersion.current);
          setStatus('บันทึกบนคลาวด์แล้ว');
        }catch(error){
          if(error instanceof SaveConflictError){markConflict(true);setStatus('พบฉบับที่ใหม่กว่า ยังไม่ได้บันทึก');}
          else setStatus('บันทึกบนคลาวด์ไม่สำเร็จ กรุณาตรวจการเชื่อมต่อ');
        }
      });
    },900);
    return()=>clearTimeout(timer);
  },[report,user,cloudLoaded,conflict]);
  useEffect(()=>{
    if(!user||!cloudLoaded||adminRoute)return;
    const uid=user.uid;
    const check=()=>{
      if(document.visibilityState!=='visible')return;
      saveChain.current=saveChain.current.then(async()=>{
        if(conflictRef.current||savesBlocked.current)return;
        try{
          const latest=await getCloudVersion(uid);
          if(latest!==baseVersion.current){markConflict(true);setStatus('พบฉบับที่ใหม่กว่า ยังไม่ได้บันทึก');}
        }catch{/* offline: the next save will check again */}
      });
    };
    document.addEventListener('visibilitychange',check);
    window.addEventListener('focus',check);
    return()=>{document.removeEventListener('visibilitychange',check);window.removeEventListener('focus',check);};
  },[user,cloudLoaded]);
  const loadLatest=async()=>{
    if(!user||!window.confirm('โหลดฉบับล่าสุดจากคลาวด์ใช่ไหม การแก้ไขในหน้านี้ที่ยังไม่ได้บันทึกจะหายไป'))return;
    setBusy(true);
    try{applyLoaded(await loadCloud(user.uid));setStatus('โหลดฉบับล่าสุดแล้ว');}
    catch{setStatus('โหลดฉบับล่าสุดไม่สำเร็จ กรุณาลองใหม่');}
    finally{setBusy(false);}
  };
  const keepThisVersion=async()=>{
    if(!user||!window.confirm('บันทึกทับด้วยฉบับในหน้านี้ใช่ไหม ฉบับที่ใหม่กว่าบนคลาวด์จะถูกแทนที่และกู้คืนไม่ได้'))return;
    setBusy(true);
    try{baseVersion.current=await overwriteCloud(user.uid,report);markConflict(false);setStatus('บันทึกบนคลาวด์แล้ว');}
    catch{setStatus('บันทึกบนคลาวด์ไม่สำเร็จ กรุณาตรวจการเชื่อมต่อ');}
    finally{setBusy(false);}
  };
  const removeMyData=async()=>{
    if(!user)return;
    const typed=window.prompt('ลบข้อมูลทั้งหมดของคุณในเว็บนี้ ได้แก่ ประวัติ บัญชีผลงาน รายงานผลงานดีเด่น และคำแถลงความสามารถ การลบกู้คืนไม่ได้ ควรดาวน์โหลดไฟล์ Word เก็บไว้ก่อน\n\nพิมพ์คำว่า ลบ เพื่อยืนยัน');
    if(typed?.trim()!=='ลบ')return;
    setBusy(true);
    savesBlocked.current=true;
    try{
      await saveChain.current;
      await deleteMyData();
      baseVersion.current=null;
      await logout();
      setStatus('ลบข้อมูลของคุณเรียบร้อยแล้ว');
    }catch{
      savesBlocked.current=false;
      setStatus('ลบข้อมูลไม่สำเร็จ กรุณาลองใหม่');
    }finally{setBusy(false);}
  };
  const validWorks=report.works.filter(w=>w.title.trim()&&w.role.trim()&&w.scope.trim());
  const selectedOutstandingWorks=new Set(report.outstandingReports.map(item=>item.workId).filter(Boolean));
  const profileDone=Boolean(report.profile.name.trim()&&report.profile.license.trim()&&report.profile.education.trim()&&report.profile.experience.trim());
  const statementDone=!requiresStatement(report.level)||report.statement.trim().length>=100;
  const outstandingDone=report.outstandingReports.length===2&&selectedOutstandingWorks.size===2&&report.outstandingReports.every(item=>item.workId&&report.works.some(work=>work.id===item.workId)&&completedSections(item)===12&&item.checkedPageCount>=40);
  const ready=profileDone&&validWorks.length>=10&&outstandingDone&&statementDone;
  const progress=Math.round((Number(profileDone)+Math.min(validWorks.length/10,1)+Number(outstandingDone)+Number(statementDone))/4*100);
  const active=useMemo(()=>report.works.find(w=>w.id===selectedWork),[report.works,selectedWork]);
  const updateWork=(id:string,patch:Partial<Work>)=>update({works:report.works.map(w=>w.id===id?{...w,...patch}:w)});
  const go=(next:Page)=>{const target=page==='works'&&(next==='statement'||next==='export')?'outstanding':next;setPage(target);setMenuOpen(false);setSelectedWork(null);window.scrollTo({top:0,behavior:'smooth'});};
  const addWork=()=>{const work=emptyWork(); update({works:[...report.works,work]});setSelectedWork(work.id);setPage('works');};
  const signIn=async()=>{try{await login();}catch(error){setStatus(error instanceof Error?error.message:'เข้าสู่ระบบไม่สำเร็จ');}};
  const downloadSection=async(section:'profile'|'works'|'statement'|'all')=>{try{await exportWord(report,section);void recordExport(section).catch(()=>{});}catch{setStatus('สร้างไฟล์ Word ไม่สำเร็จ กรุณาลองอีกครั้ง');}};
  const tabs=navigation.filter(item=>item.id!=='statement'||requiresStatement(report.level));
  if(!cloudEnabled&&!demoMode)return <main className="access-page"><div className="access-card"><h1>ยังไม่ได้เปิดใช้งานระบบบัญชี</h1><p>ผู้ดูแลต้องตั้งค่า Supabase และ Google Login ก่อนเปิดให้กรอกเอกสาร</p></div></main>;
  if(cloudEnabled&&!authReady)return <main className="access-page"><div className="access-card"><p>กำลังตรวจสอบบัญชี Google…</p></div></main>;
  if(cloudEnabled&&!user)return <main className="access-page login-preview-page"><div className="login-preview-shell"><section className="login-hero"><div className="kicker">ELECTRICALENGINEERNO.1</div><h1>จัดทำเอกสารเลื่อนระดับวิศวกรไฟฟ้าอย่างเป็นระบบ</h1><p>รวบรวมประวัติ บัญชีผลงาน รายงานผลงานดีเด่น และคำแถลงความสามารถไว้ในที่เดียว พร้อมส่งออกเป็น Word</p><button className="google-signin-button" onClick={signIn}><span className="google-logo" aria-hidden="true">G</span><span>Sign in with Google</span></button><small>ใช้งานฟรี • ข้อมูลแยกตามบัญชี Google</small></section><section className="preview-panel"><div className="preview-heading"><div className="kicker">WHAT YOU CAN DO</div><h2>ในเว็บไซต์นี้มีอะไรบ้าง</h2><p>กรอกข้อมูลตามแนวทางทีละหัวข้อ แล้วตรวจความพร้อมก่อนส่งออกเอกสาร</p></div><div className="preview-grid"><div className="preview-feature"><UserRound/><h3>ประวัติผู้ขอ</h3><p>ชื่อ เลขใบอนุญาต การศึกษา หน่วยงาน และประสบการณ์</p></div><div className="preview-feature"><BriefcaseBusiness/><h3>บัญชีผลงาน</h3><p>เพิ่มและแก้ไขผลงานได้ พร้อมติดตามเป้าหมายอย่างน้อย 10 งาน</p></div><div className="preview-feature"><FileText/><h3>รายงานผลงานดีเด่น</h3><p>จัดทำรายงานผลงานเด่น 2 งาน ตามหัวข้อสารบัญฉบับเต็ม</p></div><div className="preview-feature"><BookOpen/><h3>ตัวอย่างตามลักษณะงาน</h3><p>แนวทางสำหรับงานวางโครงการ ออกแบบ ควบคุม ตรวจสอบ และอำนวยการใช้</p></div><div className="preview-feature"><ClipboardList/><h3>คำแถลงความสามารถ</h3><p>เรียบเรียงบทบาท การตัดสินใจ และหลักฐานประกอบผลงาน</p></div><div className="preview-feature"><Download/><h3>ส่งออกเป็น Word</h3><p>รวมข้อมูลเป็นเอกสารเพื่อทบทวน แก้ไข และจัดทำฉบับยื่น</p></div></div></section><div className="privacy-note"><ShieldCheck size={18}/><span>{PRIVACY_TEXT}</span></div>{status!=='เข้าสู่ระบบด้วย Google เพื่อใช้งาน'&&<p className="access-error" role="alert">{status}</p>}</div></main>;
  if(cloudEnabled&&adminRoute)return <AdminPage user={user!}/>;
  if(cloudEnabled&&!cloudLoaded)return <main className="access-page"><div className="access-card"><h1>กำลังเปิดเอกสาร</h1><p>{status}</p>{status.startsWith('โหลดเอกสารไม่สำเร็จ')&&<button className="secondary" onClick={()=>window.location.reload()}>ลองใหม่</button>}</div></main>;
  return <div className="app-shell"><aside className={`sidebar ${menuOpen?'open':''}`}><div className="brand"><div className="brand-mark"><Sparkles size={22}/></div><div><strong>วิศวกรพร้อม</strong><small>Professional Engineer Studio</small></div></div><div className="sidebar-section">พื้นที่ทำงาน</div><nav>{tabs.map(item=><button key={item.id} className={`nav-item ${page===item.id?'active':''}`} onClick={()=>go(item.id)}><item.icon size={19}/><span>{item.label}</span>{item.id==='works'&&<span className="nav-count">{report.works.length}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><BookOpen size={21}/><strong>กรอกอย่างมั่นใจ</strong><p>มีคำแนะนำในทุกขั้นตอน และบันทึกฉบับร่างให้อัตโนมัติ</p></div><div className="sidebar-foot">เอกสารวิชาชีพ • งานวิศวกรรมไฟฟ้า</div></div></aside><main className="main"><header className="topbar"><button className="mobile-menu icon-button" onClick={()=>setMenuOpen(v=>!v)} aria-label="เปิดเมนู"><Menu size={22}/></button><div className="breadcrumb">พื้นที่ทำงาน <span>/</span> {tabs.find(t=>t.id===page)?.label}</div><div className="top-actions"><span className="save-state"><Check size={14}/>{status}</span>{cloudEnabled&&authReady&&(user?<button className="account" onClick={()=>logout()} title="ออกจากระบบ">{user.photoURL?<img src={user.photoURL} alt=""/>:<UserRound size={17}/>}<span>{user.displayName?.split(' ')[0]||'บัญชีของฉัน'}</span><LogOut size={15}/></button>:<button className="login" onClick={signIn}><LogIn size={16}/> เข้าสู่ระบบ Google</button>)}</div></header><div className="content">{conflict&&<div className="conflict-banner" role="alert"><div><strong>มีฉบับที่ใหม่กว่าในบัญชีนี้</strong><p>เอกสารถูกแก้จากอีกเครื่องหรืออีกแท็บ ระบบหยุดบันทึกไว้ก่อนเพื่อไม่ให้งานหาย เลือกว่าจะใช้ฉบับไหน</p></div><div className="conflict-actions"><button className="primary" disabled={busy} onClick={()=>void loadLatest()}>โหลดฉบับล่าสุด</button><button className="secondary" disabled={busy} onClick={()=>void keepThisVersion()}>บันทึกทับด้วยฉบับในหน้านี้</button></div></div>}
  {page==='overview'&&<><div className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR PROFESSIONAL JOURNEY</div><h1>ทุกก้าวของวิศวกร<br/><em>เริ่มจากผลงานของคุณ</em></h1><p>รวบรวมประวัติ บัญชีผลงาน และคำแถลงความสามารถ<br className="desktop-only"/> ในที่เดียว พร้อมจัดทำเอกสารเพื่อยื่นเลื่อนระดับ</p><button className="primary" onClick={()=>go('profile')}>เริ่มจัดทำเอกสาร <ArrowRight size={18}/></button></div><div className="hero-visual"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="paper"><div className="paper-icon"><FileText size={25}/></div><div className="paper-line long"/><div className="paper-line"/><div className="paper-line medium"/><div className="paper-divider"/><div className="paper-row"><span/><span/><span/></div><div className="paper-row"><span/><span/><span/></div><div className="paper-row"><span/><span/><span/></div><div className="paper-badge"><CheckCircle2 size={16}/> พร้อมส่งออก</div></div><div className="sparkle one">✦</div><div className="sparkle two">✧</div></div></div><div className="section-heading"><div><div className="kicker">ภาพรวมเอกสาร</div><h2>เส้นทางของคุณ</h2></div><div className="level-select"><span>ระดับที่ต้องการยื่น</span><select value={report.level} onChange={e=>update({level:e.target.value as Level})}>{LEVELS.map(level=><option key={level}>{level}</option>)}</select><ChevronDown size={16}/></div></div><div className="summary-grid"><div className="summary-card"><div className="summary-icon blue"><UserRound size={22}/></div><div><small>ประวัติส่วนตัว</small><strong>{profileDone?'ครบถ้วน':'รอข้อมูล'}</strong><span>{profileDone?'ข้อมูลสำคัญพร้อมแล้ว':'กรอกข้อมูลหลัก 4 รายการ'}</span></div><button onClick={()=>go('profile')} aria-label="ไปที่ประวัติ"><ArrowRight size={18}/></button></div><div className="summary-card"><div className="summary-icon mint"><BriefcaseBusiness size={22}/></div><div><small>บัญชีผลงาน</small><strong>{validWorks.length}<b> / 10 งาน</b></strong><span>{validWorks.length>=10?'ครบจำนวนขั้นต่ำแล้ว':'ต้องมีอย่างน้อย 10 งาน'}</span></div><button onClick={()=>go('works')} aria-label="ไปที่บัญชีผลงาน"><ArrowRight size={18}/></button></div><div className="summary-card"><div className="summary-icon sand"><ClipboardList size={22}/></div><div><small>คำแถลงความสามารถ</small><strong>{requiresStatement(report.level)?statementDone?'ครบถ้วน':'รอข้อมูล':'ไม่ต้องจัดทำ'}</strong><span>{requiresStatement(report.level)?'อธิบายความสามารถจากผลงาน':'สำหรับระดับนี้ไม่ต้องใช้'}</span></div><button onClick={()=>go(requiresStatement(report.level)?'statement':'export')} aria-label="ไปยังขั้นตอนถัดไป"><ArrowRight size={18}/></button></div></div><div className="bottom-grid"><div className="panel progress-panel"><div className="panel-title"><span className="mini-icon"><Sparkles size={18}/></span><h3>ความพร้อมของเอกสาร</h3></div><div className="progress-number">{progress}<span>%</span></div><div className="progress-track"><span style={{width:`${progress}%`}}/></div><p>{ready?'ข้อมูลหลักครบแล้ว คุณสามารถตรวจทานและส่งออกเอกสารได้':'ค่อย ๆ เติมข้อมูลให้ครบ ระบบจะบันทึกความคืบหน้าของคุณ'}</p><button className="text-button" onClick={()=>go(ready?'export':!profileDone?'profile':validWorks.length<10?'works':!outstandingDone?'outstanding':requiresStatement(report.level)&&!statementDone?'statement':'export')}>{ready?'ไปหน้าส่งออก':'ทำขั้นตอนถัดไป'} <ArrowRight size={16}/></button></div><div className="panel steps-panel"><div className="panel-title"><span className="mini-icon peach"><GraduationCap size={19}/></span><h3>เริ่มต้นอย่างไร</h3></div><div className="step"><span>01</span><div><strong>เลือกประเภทการยื่น</strong><p>เลือกระดับที่ต้องการ เพื่อแสดงเอกสารที่เกี่ยวข้อง</p></div></div><div className="step"><span>02</span><div><strong>กรอกประวัติและผลงาน</strong><p>เพิ่มผลงานที่แสดงบทบาทและความรับผิดชอบ</p></div></div><div className="step"><span>03</span><div><strong>ตรวจทานและส่งออก Word</strong><p>นำไฟล์ไปตรวจแก้ก่อนยื่นตามข้อกำหนดล่าสุด</p></div></div></div></div></>}
  {page==='profile'&&<><div className="page-intro"><div className="kicker">STEP 01 / PROFILE</div><h1>ประวัติของคุณ</h1><p>เริ่มจากข้อมูลพื้นฐานที่จะใช้ในเอกสารทุกฉบับ ระบบบันทึกให้อัตโนมัติ</p></div><div className="panel form-panel"><div className="form-section-title"><UserRound size={21}/><div><h3>ข้อมูลผู้ขอเลื่อนระดับ</h3><p>ใช้ข้อมูลตรงกับเอกสารราชการและใบอนุญาต</p></div></div><div className="form-grid">{(Object.keys(profileLabels) as (keyof Profile)[]).map(key=><Field key={key} label={profileLabels[key]} guide={guides[key]} value={report.profile[key]} onChange={value=>update({profile:{...report.profile,[key]:value}})} multiline={key==='experience'||key==='education'} />)}</div></div><div className="panel form-panel history-panel"><div className="history-heading"><div className="form-section-title"><GraduationCap size={21}/><div><h3>ประวัติเพิ่มเติม</h3><p>เพิ่มประสบการณ์ทำงานหรือบทบาทที่ผ่านมาได้หลายรายการ</p></div></div><button className="secondary" onClick={()=>update({histories:[...report.histories,{id:crypto.randomUUID(),title:'',period:'',details:''}]})}><Plus size={17}/> เพิ่มประวัติ</button></div>{report.histories.length===0?<p className="history-empty">ยังไม่มีประวัติเพิ่มเติม</p>:report.histories.map((history,index)=><div className="history-entry" key={history.id}><div className="history-entry-head"><strong>รายการที่ {index+1}</strong><button className="danger" onClick={()=>update({histories:report.histories.filter(h=>h.id!==history.id)})}><Trash2 size={15}/> ลบ</button></div><div className="form-grid"><Field label="ตำแหน่ง / หัวข้อ" value={history.title} onChange={title=>update({histories:report.histories.map(h=>h.id===history.id?{...h,title}:h)})}/><Field label="ช่วงเวลา" value={history.period} onChange={period=>update({histories:report.histories.map(h=>h.id===history.id?{...h,period}:h)})}/><Field label="รายละเอียดประสบการณ์" value={history.details} multiline onChange={details=>update({histories:report.histories.map(h=>h.id===history.id?{...h,details}:h)})}/></div></div>)}</div><div className="form-footer"><span><Save size={17}/> บันทึกอัตโนมัติ</span><button className="primary" onClick={()=>go('works')}>ไปบัญชีผลงาน <ArrowRight size={17}/></button></div></>}
  {page==='works'&&<><div className="page-intro with-action"><div><div className="kicker">STEP 02 / WORK PORTFOLIO</div><h1>บัญชีผลงาน</h1><p>คัดเลือกผลงานที่สะท้อนบทบาทและการตัดสินใจทางวิศวกรรมของคุณ</p></div><button className="primary" onClick={addWork}><Plus size={18}/> เพิ่มผลงาน</button></div><div className="work-progress"><div><strong>{validWorks.length} จาก 10 งาน</strong><span>ผลงานที่กรอกข้อมูลหลักครบถ้วน</span></div><div className="progress-track"><span style={{width:`${Math.min(validWorks.length*10,100)}%`}}/></div></div>{report.works.length===0?<div className="empty-state"><div><BriefcaseBusiness size={33}/></div><h3>เริ่มบันทึกผลงานแรกของคุณ</h3><p>เพิ่มโครงการที่คุณมีบทบาทรับผิดชอบ พร้อมอธิบายรายละเอียดทางวิศวกรรม</p><button className="secondary" onClick={addWork}><Plus size={18}/> เพิ่มผลงานแรก</button></div>:<div className="work-list">{report.works.map((w,i)=><button className="work-card" key={w.id} onClick={()=>setSelectedWork(w.id)}><span className="work-index">{String(i+1).padStart(2,'0')}</span><span className="work-main"><strong>{w.title||'ผลงานที่ยังไม่ได้ตั้งชื่อ'}</strong><small>{w.client||'ยังไม่ระบุเจ้าของโครงการ'} {w.period&&`• ${w.period}`}</small></span><span className={`work-chip ${w.title&&w.role&&w.scope?'complete':''}`}>{w.title&&w.role&&w.scope?'ข้อมูลหลักครบ':'กำลังกรอก'}</span><ArrowRight size={18}/></button>)}</div>}<div className="form-footer"><span><CircleHelp size={17}/> ต้องมีผลงานที่กรอกข้อมูลหลักครบอย่างน้อย 10 งาน</span><button className="primary" onClick={()=>go('outstanding')}>ขั้นตอนถัดไป <ArrowRight size={17}/></button></div></>}
  {page==='outstanding'&&<OutstandingPage report={report} onChange={outstandingReports=>update({outstandingReports})} onNext={()=>go(requiresStatement(report.level)?'statement':'export')}/>}
  {page==='statement'&&requiresStatement(report.level)&&<><div className="page-intro"><div className="kicker">STEP 03 / COMPETENCY STATEMENT</div><h1>คำแถลงความสามารถ</h1><p>เขียนจากประสบการณ์จริง โดยเชื่อมโยงกับผลงานในบัญชีของคุณ</p></div><div className="statement-layout"><div className="panel form-panel"><div className="form-section-title"><ClipboardList size={22}/><div><h3>คำแถลงสำหรับ{report.level}</h3><p>อธิบายสิ่งที่ท่านทำ วิธีคิด และผลลัพธ์</p></div></div><Field label="คำแถลงความสามารถ" value={report.statement} onChange={statement=>update({statement})} multiline placeholder="ข้าพเจ้าได้ปฏิบัติงานด้านวิศวกรรมไฟฟ้า โดยรับผิดชอบ..." guide="อ้างอิงโครงการที่กรอกไว้ ระบุบทบาท การวิเคราะห์ การใช้มาตรฐาน และผลลัพธ์ที่ตรวจสอบได้"/><div className="word-count">{report.statement.trim().length} ตัวอักษร • แนะนำอย่างน้อย 100 ตัวอักษรสำหรับฉบับร่าง</div></div><div className="panel guidance"><div className="mini-icon"><BookOpen size={20}/></div><h3>แนวทางการเขียน</h3><ol><li>ระบุบริบทและความซับซ้อนของงาน</li><li>อธิบายบทบาทที่ลงมือทำด้วยตนเอง</li><li>ยกตัวอย่างการคำนวณ วิเคราะห์ หรือแก้ปัญหา</li><li>ระบุมาตรฐานและเหตุผลที่เลือกใช้</li><li>สรุปผลและบทเรียนจากการปฏิบัติงาน</li></ol><div className="guidance-note"><ShieldCheck size={18}/><span>ตรวจสอบหัวข้อและแบบฟอร์มล่าสุดของสภาวิศวกรก่อนยื่นจริง</span></div></div></div><div className="form-footer"><span><Save size={17}/> บันทึกอัตโนมัติ</span><button className="primary" onClick={()=>go('export')}>ตรวจทานเอกสาร <ArrowRight size={17}/></button></div></>}
  {page==='export'&&<><div className="page-intro"><div className="kicker">FINAL STEP / EXPORT</div><h1>เอกสารของคุณพร้อมแค่ไหน</h1><p>ตรวจความครบถ้วนก่อนดาวน์โหลดไฟล์ Word เพื่อนำไปแก้ไขหรือยื่นตามแบบฟอร์มที่กำหนด</p></div><div className="review-list"><div className="review-item"><span className={profileDone?'review-ok':'review-pending'}>{profileDone?<Check size={19}/>:<UserRound size={19}/>}</span><div><strong>ประวัติผู้ขอเลื่อนระดับ</strong><p>{profileDone?'ข้อมูลหลักครบแล้ว':'กรอกชื่อ ใบอนุญาต การศึกษา และประสบการณ์'}</p></div><button onClick={()=>go('profile')}>แก้ไข <ArrowRight size={16}/></button></div><div className="review-item"><span className={validWorks.length>=10?'review-ok':'review-pending'}>{validWorks.length>=10?<Check size={19}/>:<BriefcaseBusiness size={19}/>}</span><div><strong>บัญชีผลงาน</strong><p>{validWorks.length} / 10 งานที่มีชื่อโครงการ บทบาท และรายละเอียดงาน</p></div><button onClick={()=>go('works')}>แก้ไข <ArrowRight size={16}/></button></div>{requiresStatement(report.level)&&<div className="review-item"><span className={statementDone?'review-ok':'review-pending'}>{statementDone?<Check size={19}/>:<ClipboardList size={19}/>}</span><div><strong>คำแถลงความสามารถ</strong><p>{statementDone?'มีเนื้อหาสำหรับฉบับร่างแล้ว':'เพิ่มรายละเอียดประสบการณ์และความสามารถ'}</p></div><button onClick={()=>go('statement')}>แก้ไข <ArrowRight size={16}/></button></div>}<div className="review-item"><span className={outstandingDone?'review-ok':'review-pending'}>{outstandingDone?<Check size={19}/>:<FileText size={19}/>}</span><div><strong>รายงานผลงานวิศวกรรมดีเด่น 2 งาน</strong><p>{selectedOutstandingWorks.size} / 2 โครงการที่เลือก • รายงานแต่ละงานต้องกรอกครบ 12 หัวข้อและตรวจได้อย่างน้อย 40 หน้าใน Word</p></div><button onClick={()=>go('outstanding')}>แก้ไข <ArrowRight size={16}/></button></div></div><div className="panel export-panel"><div className="export-icon"><FileText size={27}/></div><div><h3>ดาวน์โหลดเป็น Word (.docx)</h3><p>เลือกส่งออกทั้งหมดหรือเฉพาะส่วนที่ต้องการ ไฟล์แก้ไขต่อใน Microsoft Word ได้</p></div><div className="export-actions"><button className="primary" onClick={()=>void downloadSection('all')}><Download size={17}/> ดาวน์โหลดทั้งหมด</button><div className="export-secondary"><button onClick={()=>void downloadSection('profile')}>ประวัติ</button><button onClick={()=>void downloadSection('works')}>บัญชีผลงาน</button>{requiresStatement(report.level)&&<button onClick={()=>void downloadSection('statement')}>คำแถลง</button>}</div></div></div>{!ready&&<p className="export-warning"><CircleHelp size={16}/> ยังมีข้อมูลไม่ครบ คุณสามารถดาวน์โหลดฉบับร่างและกลับมาแก้ไขได้</p>}{cloudEnabled&&user&&<div className="panel data-panel"><div><h3>ข้อมูลของฉัน</h3><p>{PRIVACY_TEXT}</p><p>การลบจะลบเฉพาะข้อมูลในเว็บนี้ ไม่กระทบบัญชี Google ของคุณ</p></div><button className="danger-button" disabled={busy} onClick={()=>void removeMyData()}><Trash2 size={16}/> ลบข้อมูลทั้งหมดของฉัน</button></div>}</>}
  </div></main>{menuOpen&&<button className="menu-backdrop" aria-label="ปิดเมนู" onClick={()=>setMenuOpen(false)}/ >}{active&&<div className="modal-backdrop" onClick={()=>setSelectedWork(null)}><div className="work-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="kicker">WORK DETAIL</div><h2>{active.title||'เพิ่มรายละเอียดผลงาน'}</h2></div><button className="icon-button" onClick={()=>setSelectedWork(null)} aria-label="ปิด"><X size={22}/></button></div><div className="modal-body"><div className="form-grid">{(Object.keys(workLabels) as (keyof Omit<Work,'id'>)[]).map(key=><Field key={key} label={workLabels[key]} guide={workGuides[key]} value={active[key]} onChange={value=>updateWork(active.id,{[key]:value})} multiline={['role','scope','outcome'].includes(key)} />)}</div></div><div className="modal-footer"><button className="danger" onClick={()=>{if(window.confirm('ลบผลงานนี้หรือไม่?')){update({works:report.works.filter(w=>w.id!==active.id)});setSelectedWork(null);}}}><Trash2 size={16}/> ลบผลงาน</button><button className="primary" onClick={()=>setSelectedWork(null)}>บันทึกและปิด <Check size={17}/></button></div></div></div>}</div>;
}
