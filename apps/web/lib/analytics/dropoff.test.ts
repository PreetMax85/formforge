import { describe, expect, it } from 'vitest';
import type { DropoffInsights } from '@repo/shared';
import { readDropoff } from './dropoff';

const insights = (visits: number, left: number[]): DropoffInsights => ({
  visits, submitted: 0, inProgress: 0, minimumVisits: 20,
  worstFieldId: left.some((n) => n > 0) ? `q${left.indexOf(Math.max(...left))}` : null,
  questions: left.map((n, i) => ({
    fieldId: `q${i}`, label: `Ask ${i + 1}`, number: i + 1, reached: visits, left: n, leaveRange: null, medianMs: null, earlier: null,
  })),
});

describe('readDropoff', () => {
  it('names the question once enough people have left it', () => {
    expect(readDropoff(insights(40, [1, 9, 2]))).toMatchObject({ headline: 'Question 2 loses the most people: “Ask 2”', worst: { number: 2 } });
  });

  it('names nothing on few visits, however lopsided they look', () => {
    expect(readDropoff(insights(8, [0, 7, 0]))).toEqual({ headline: 'Too early to name a problem question.', worst: null, small: true });
  });

  it('names nothing when the losses could be chance', () => {
    expect(readDropoff(insights(40, [1, 3, 2])).worst).toBeNull();
  });

  it('says so when nobody has left', () => {
    expect(readDropoff(insights(40, [0, 0])).headline).toBe('Nobody has left partway yet.');
  });
});
