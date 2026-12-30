import { describe, expect, it } from 'vitest';
import { responsesToCsv, type CsvResponse } from './responsesCsv';

const response = (id: string, answers: [string, string, string | string[]][]): CsvResponse => ({
  id, respondentName: null, respondentEmail: null, createdAt: '2026-12-30T10:00:00.000Z',
  answers: answers.map(([fieldId, fieldLabel, value]) => ({ fieldId, fieldLabel, value })),
});
const questions = [{ id: 'a', label: 'Name' }, { id: 'b', label: 'Tools' }];
const lines = (csv: string) => csv.replace('\uFEFF', '').split('\r\n');

describe('responsesToCsv', () => {
  it('gives every question its own column, in form order', () => {
    const [header, row] = lines(responsesToCsv(questions, [response('r1', [['b', 'Tools', ['Saw', 'Drill']], ['a', 'Name', 'Mia']])]));
    expect(header).toBe('"Submitted at (UTC)","Name","Email","Name","Tools","Response ID"');
    expect(row).toBe('"2026-12-30T10:00:00.000Z","","","Mia","Saw, Drill","r1"');
  });

  it('keeps answers to removed questions and leaves skipped ones empty', () => {
    const [header, row] = lines(responsesToCsv(questions, [response('r1', [['old', 'Age (removed)', '30']])]));
    expect(header).toContain('"Tools","Age (removed)"');
    expect(row).toContain('"","","30","r1"');
  });

  it('writes answers stored as numbers or booleans', () => {
    // The column is JSON, and older rows hold ratings as numbers.
    const csv = responsesToCsv(questions, [response('r1', [['a', 'Name', 8 as unknown as string], ['b', 'Tools', true as unknown as string]])]);
    expect(csv).toContain('"8","Yes","r1"');
  });

  it('stops an answer from running as a spreadsheet formula', () => {
    const csv = responsesToCsv(questions, [response('r1', [['a', 'Name', '=HYPERLINK("http://x")'], ['b', 'Tools', '-5']])]);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
    expect(csv).toContain('"-5"');
  });
});
