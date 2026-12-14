export type HomePage = 'profile' | 'works' | 'outstanding' | 'statement' | 'export';
export type HomeCard = { page: HomePage; label: string; value: string; done: boolean };
export type HomeState = { profileDone: boolean; validWorks: number; outstandingComplete: number; statementRequired: boolean; statementDone: boolean; ready: boolean };

export function homeCards(s: HomeState): HomeCard[] {
  const doneText = (done: boolean) => (done ? 'ครบแล้ว' : 'ยังไม่ครบ');
  const cards: HomeCard[] = [
    { page: 'profile', label: 'ประวัติ', value: doneText(s.profileDone), done: s.profileDone },
    { page: 'works', label: 'บัญชีผลงาน', value: `${s.validWorks}/10`, done: s.validWorks >= 10 },
    { page: 'outstanding', label: 'รายงานผลงานดีเด่น', value: `${s.outstandingComplete}/2`, done: s.outstandingComplete >= 2 },
  ];
  if (s.statementRequired) cards.push({ page: 'statement', label: 'คำแถลงความสามารถ', value: doneText(s.statementDone), done: s.statementDone });
  cards.push({ page: 'export', label: 'ส่งออก', value: s.ready ? 'พร้อมส่งออก' : 'ยังไม่พร้อม', done: s.ready });
  return cards;
}

export function nextCardPage(cards: HomeCard[]): HomePage {
  return cards.find(card => !card.done)?.page ?? 'export';
}

export function greetingName(displayName: string | null | undefined): string {
  return displayName?.trim().split(/\s+/)[0] ?? '';
}
