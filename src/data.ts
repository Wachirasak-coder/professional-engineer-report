export type Level = 'สามัญวิศวกรไฟฟ้า' | 'วุฒิวิศวกรไฟฟ้า' | 'ภาคีวิศวกรพิเศษไฟฟ้า';
export type Profile = { name: string; license: string; education: string; organization: string; position: string; experience: string; email: string; phone: string };
export type Work = { id: string; title: string; client: string; location: string; period: string; role: string; scope: string; standard: string; outcome: string; verifier: string };
export type History = { id: string; title: string; period: string; details: string };
import type { WorkType } from './work-types';
export type Figure = { id: string; section: string; caption: string };
// checkedPageCount is no longer shown; kept so older saved reports still load.
export type OutstandingReport = { id: string; workId: string; workType?: WorkType; sections: Record<string,string>; figures?: Figure[]; evidence: string; checkedPageCount: number; updatedAt: string };
export type Report = { level: Level; profile: Profile; histories: History[]; works: Work[]; outstandingReports: OutstandingReport[]; statement: string; updatedAt: string };
export const LEVELS: Level[] = ['สามัญวิศวกรไฟฟ้า','วุฒิวิศวกรไฟฟ้า','ภาคีวิศวกรพิเศษไฟฟ้า'];
export const STANDARD = 'มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2564';
export const emptyProfile: Profile = { name:'',license:'',education:'',organization:'',position:'',experience:'',email:'',phone:'' };
export const emptyWork = (): Work => ({ id: crypto.randomUUID(), title:'',client:'',location:'',period:'',role:'',scope:'',standard:STANDARD,outcome:'',verifier:'' });
export const emptyReport = (): Report => ({ level:LEVELS[0], profile:{...emptyProfile},histories:[],works:[],outstandingReports:[],statement:'',updatedAt:new Date().toISOString() });
export const requiresStatement = (level: Level) => level !== 'ภาคีวิศวกรพิเศษไฟฟ้า';
