import type { Figure, OutstandingReport } from './data';
import { OUTSTANDING_SECTIONS, SECTION_PROMPTS, promptKey, type OutstandingKey } from './outstanding';
import type { WorkType } from './work-types';

// Chapters where a figure makes sense. Preface, acknowledgements and references stay text only.
export const FIGURE_SECTIONS: OutstandingKey[] = ['introduction', 'scope', 'objectives', 'sources', 'principles', 'implementation', 'results', 'impact', 'conclusion'];
export const canHaveFigures = (section: OutstandingKey) => FIGURE_SECTIONS.includes(section);

type Preset = [OutstandingKey, string];
const COMMON: Preset[] = [
  ['introduction', 'แผนที่และที่ตั้งโครงการ'],
  ['introduction', 'Single Line Diagram ภาพรวมของระบบไฟฟ้า'],
];
const PRESETS: Record<WorkType, Preset[]> = {
  planning: [
    ['sources', 'กราฟความต้องการใช้ไฟฟ้าปัจจุบัน (Load Profile)'],
    ['principles', 'แผนผังเปรียบเทียบทางเลือกของโครงการ'],
    ['implementation', 'แผนงานโครงการ (Gantt Chart)'],
    ['results', 'Single Line Diagram ของแนวทางที่เลือก'],
    ['impact', 'กราฟเปรียบเทียบค่าใช้จ่ายและผลตอบแทนของแต่ละทางเลือก'],
  ],
  design: [
    ['sources', 'ตารางโหลด (Load Schedule)'],
    ['principles', 'Single Line Diagram ที่ออกแบบ'],
    ['principles', 'แบบแปลนการเดินสายและตำแหน่งอุปกรณ์'],
    ['results', 'ตารางผลคำนวณขนาดสายและอุปกรณ์ป้องกัน'],
    ['results', 'ผลคำนวณกระแสลัดวงจรและแรงดันตก'],
    ['impact', 'รูปถ่ายระบบที่ติดตั้งแล้วเสร็จ'],
  ],
  control: [
    ['sources', 'แบบก่อสร้างที่ใช้ควบคุมงาน'],
    ['implementation', 'แผนงานและความก้าวหน้าของงานติดตั้ง'],
    ['implementation', 'รูปถ่ายหน้างานระหว่างติดตั้ง'],
    ['results', 'ผลทดสอบก่อนจ่ายไฟ เช่น ค่าความต้านทานฉนวน'],
    ['results', 'รูปถ่ายงานที่ติดตั้งแล้วเสร็จ'],
    ['impact', 'แบบสร้างจริง (As-built Drawing)'],
  ],
  inspection: [
    ['sources', 'รูปถ่ายสภาพอุปกรณ์ก่อนตรวจสอบ'],
    ['principles', 'แผนผังจุดตรวจวัด'],
    ['results', 'ภาพถ่ายความร้อน (Thermoscan) ของจุดที่พบปัญหา'],
    ['results', 'ตารางผลตรวจวัดเทียบกับเกณฑ์มาตรฐาน'],
    ['impact', 'รูปถ่ายหลังแก้ไข'],
  ],
  operation: [
    ['sources', 'กราฟการใช้พลังงานหรือสถิติเหตุขัดข้องย้อนหลัง'],
    ['implementation', 'แผนบำรุงรักษาเชิงป้องกัน (PM Schedule)'],
    ['implementation', 'รูปถ่ายการบำรุงรักษาอุปกรณ์หลัก'],
    ['results', 'กราฟเปรียบเทียบก่อนและหลังปรับปรุง'],
    ['impact', 'สรุปตัวชี้วัด (KPI) ของระบบหลังดำเนินการ'],
  ],
};

export const presetFigures = (workType: WorkType): Figure[] =>
  [...COMMON, ...PRESETS[workType]].map(([section, caption]) => ({ id: crypto.randomUUID(), section, caption }));

// Figures in report order: by chapter, then in the order they were added within the chapter.
export function orderedFigures(report: OutstandingReport): Figure[] {
  const figures = report.figures || [];
  return OUTSTANDING_SECTIONS.flatMap(section => figures.filter(figure => figure.section === section.key));
}

// Figures are numbered 1, 2, 3 ... through the whole report, because chapters in the Word file are not numbered.
export function figureNumbers(report: OutstandingReport): Map<string, number> {
  return new Map(orderedFigures(report).map((figure, index) => [figure.id, index + 1]));
}

// Page estimate for the Word draft: TH Sarabun New 16 pt on A4 with this app's margins holds roughly
// 2,600 characters per page. Each chapter starts on a new page and each figure box takes about half a page.
const CHARS_PER_PAGE = 2600; // on the low side on purpose, so the estimate does not run ahead of the real page count
const PROMPT_HEADING_CHARS = 160;
const FIGURE_PAGES = 0.5;
export function estimatePages(report: OutstandingReport): number {
  const figures = report.figures || [];
  let pages = 1 + 2; // cover, table of contents
  let open: number | null = null; // size of the chapter still being laid out
  OUTSTANDING_SECTIONS.forEach(section => {
    const prompts = SECTION_PROMPTS[section.key];
    const written = prompts.map((_, i) => (report.sections[promptKey(section.key, i)] || '').trim().length);
    const extra = (report.sections[section.key] || '').trim().length;
    if (section.key === 'acknowledgements' && extra + written.reduce((a, b) => a + b, 0) === 0) return;
    // an empty prompt still prints a short "[กรอกข้อมูล: ...]" line
    const text = extra + written.reduce((sum, length) => sum + Math.max(length, 40), 0) + prompts.length * PROMPT_HEADING_CHARS;
    const size = text / CHARS_PER_PAGE + figures.filter(f => f.section === section.key).length * FIGURE_PAGES;
    if (section.key === 'implementation') { open = (open ?? 0) + size; return; } // no page break before this chapter
    if (open !== null) pages += Math.max(1, Math.ceil(open));
    open = size;
  });
  if (open !== null) pages += Math.max(1, Math.ceil(open));
  pages += Math.max(1, Math.ceil((report.evidence || '').trim().length / CHARS_PER_PAGE));
  return pages;
}
