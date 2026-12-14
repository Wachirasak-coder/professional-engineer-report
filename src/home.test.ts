import { describe, expect, it } from 'vitest';
import { greetingName, homeCards, nextCardPage } from './home';

const base = { profileDone: false, validWorks: 6, outstandingComplete: 1, statementRequired: true, statementDone: false, ready: false };

describe('homeCards', () => {
  it('lists the five sections with Thai labels and progress values', () => {
    const cards = homeCards(base);
    expect(cards.map(c => c.label)).toEqual(['ประวัติ', 'บัญชีผลงาน', 'รายงานผลงานดีเด่น', 'คำแถลงความสามารถ', 'ส่งออก']);
    expect(cards.map(c => c.value)).toEqual(['ยังไม่ครบ', '6/10', '1/2', 'ยังไม่ครบ', 'ยังไม่พร้อม']);
    expect(cards.map(c => c.page)).toEqual(['profile', 'works', 'outstanding', 'statement', 'export']);
  });
  it('drops the statement card when the level needs none', () => {
    expect(homeCards({ ...base, statementRequired: false }).map(c => c.page)).toEqual(['profile', 'works', 'outstanding', 'export']);
  });
  it('marks works done only at 10 or more', () => {
    expect(homeCards({ ...base, validWorks: 9 })[1].done).toBe(false);
    expect(homeCards({ ...base, validWorks: 12 })[1]).toMatchObject({ value: '12/10', done: true });
  });
  it('shows finished states', () => {
    const cards = homeCards({ profileDone: true, validWorks: 10, outstandingComplete: 2, statementRequired: true, statementDone: true, ready: true });
    expect(cards.map(c => c.value)).toEqual(['ครบแล้ว', '10/10', '2/2', 'ครบแล้ว', 'พร้อมส่งออก']);
    expect(cards.every(c => c.done)).toBe(true);
  });
});

describe('nextCardPage', () => {
  it('picks the first unfinished section', () => {
    expect(nextCardPage(homeCards({ ...base, profileDone: true }))).toBe('works');
    expect(nextCardPage(homeCards(base))).toBe('profile');
  });
  it('falls back to export when everything is done', () => {
    expect(nextCardPage(homeCards({ profileDone: true, validWorks: 10, outstandingComplete: 2, statementRequired: false, statementDone: true, ready: true }))).toBe('export');
  });
});

describe('greetingName', () => {
  it('uses the first word of the display name', () => {
    expect(greetingName('Wachirasak Lee')).toBe('Wachirasak');
    expect(greetingName('  วชิรศักดิ์  ลี ')).toBe('วชิรศักดิ์');
  });
  it('returns empty text when there is no name', () => {
    expect(greetingName(null)).toBe('');
    expect(greetingName(undefined)).toBe('');
    expect(greetingName('   ')).toBe('');
  });
});
