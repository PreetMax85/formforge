import { describe, it, expect } from 'vitest';
import { QUIET_AFTER_MS, WORDING_LIMIT, leaveRange, summarizeVisits, type Visit } from './dropoff';

const now = new Date('2026-12-30T12:00:00Z');
const old = new Date(now.getTime() - QUIET_AFTER_MS - 1);
const questions = [{ id: 'a', label: 'Name?' }, { id: 'b', label: 'Budget?' }];

function visit(seen: string[], submitted: boolean, updatedAt = old, wording = 'Budget?'): Visit {
  return {
    steps: seen.map((fieldId) => ({ fieldId, ms: 1000, wording: fieldId === 'a' ? 'Name?' : wording })),
    submitted,
    updatedAt,
  };
}

describe('summarizeVisits', () => {
  it('counts people as lost on the last question they saw, only if they did not submit', () => {
    const result = summarizeVisits([visit(['a', 'b'], true, now), visit(['a', 'b'], false), visit(['a', 'b'], false), visit(['a'], false)], questions, now);
    expect(result.questions.map((q) => [q.reached, q.left])).toEqual([[4, 1], [3, 2]]);
    expect(result.worstFieldId).toBe('b');
    expect(result).toMatchObject({ visits: 4, submitted: 1, inProgress: 0 });
  });

  it('leaves out visits that may still be going on', () => {
    const result = summarizeVisits([visit(['a'], false, now)], questions, now);
    expect(result).toMatchObject({ visits: 0, inProgress: 1, worstFieldId: null });
  });

  it('names nobody when two questions are level', () => {
    const tied = summarizeVisits([visit(['a'], false), visit(['b'], false)], questions, now);
    expect(tied.worstFieldId).toBeNull();
  });

  it('does not call a long question reworded', () => {
    const label = 'x'.repeat(300);
    const result = summarizeVisits(
      [{ steps: [{ fieldId: 'a', ms: 1, wording: label.slice(0, WORDING_LIMIT) }], submitted: true, updatedAt: old }],
      [{ id: 'a', label }], now,
    );
    expect(result.questions[0]).toMatchObject({ reached: 1, earlier: null });
  });

  it('keeps an earlier wording apart from the current one', () => {
    const result = summarizeVisits([visit(['a', 'b'], false, old, 'How much money?'), visit(['a', 'b'], true)], questions, now);
    expect(result.questions[1]).toMatchObject({ reached: 1, left: 0, earlier: { reached: 1, left: 1 } });
  });
});

describe('leaveRange', () => {
  it('is wide for a handful of visits and narrows with more', () => {
    const few = leaveRange(1, 4)!;
    const many = leaveRange(100, 400)!;
    expect(few.high - few.low).toBeGreaterThan(0.5);
    expect(many.high - many.low).toBeLessThan(0.1);
    expect(leaveRange(0, 0)).toBeNull();
  });
});
