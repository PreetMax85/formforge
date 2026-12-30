import { describe, it, expect } from 'vitest';
import { computeFormHealthScore, generateFormInsightsSummary } from './analytics.service';
import type { AnswerCount, FormStats, FormAnalyticsStats } from '@repo/shared';

const realisticStats: FormStats = {
  completionRate:           0.62,
  recentResponses:          30,
  previousResponses:        20,
  avgFieldsAnswered:        4,
  totalFields:              6,
  totalUnconditionalFields: 5,
};

describe('computeFormHealthScore', () => {
  it('returns integer between 0 and 100', () => {
    const score = computeFormHealthScore(realisticStats);
    expect(score).not.toBeNull();
    expect(Number.isInteger(score as number)).toBe(true);
    expect(score as number).toBeGreaterThanOrEqual(0);
    expect(score as number).toBeLessThanOrEqual(100);
  });

  it('weights completion rate at 50%', () => {
    // Isolate completion's contribution: max completion (1.0), zero everything else.
    // - completionScore = 100 → contributes 100 * 0.50 = 50
    // - velocityScore   = 0   → 0
    // - engagementScore = 0   (avgFieldsAnswered / totalFields = 0)
    const score = computeFormHealthScore({
      completionRate:           1,
      recentResponses:          0,
      previousResponses:        0,
      avgFieldsAnswered:        0,
      totalFields:              1,
      totalUnconditionalFields: 1,
    });
    expect(score).toBe(50);
  });
});

describe('generateFormInsightsSummary', () => {
  it('returns array of FormInsight objects', () => {
    const stats: FormAnalyticsStats = {
      ...realisticStats,
      totalResponses: 50,
      answerCounts:   [],
    };
    const insights = generateFormInsightsSummary(stats);
    expect(Array.isArray(insights)).toBe(true);
    expect(insights.length).toBeGreaterThan(0);
    for (const insight of insights) {
      expect(['positive', 'warning', 'neutral']).toContain(insight.type);
      expect(typeof insight.icon).toBe('string');
      expect(typeof insight.message).toBe('string');
      expect(insight.message.length).toBeGreaterThan(0);
    }
  });
});

describe('generateFormInsightsSummary with sparse data', () => {
  it('returns no insights when there is not enough data for a health score', () => {
    const insights = generateFormInsightsSummary({
      completionRate:           0,
      recentResponses:          0,
      previousResponses:        0,
      avgFieldsAnswered:        0,
      totalFields:              3,
      totalUnconditionalFields: 3,
      totalResponses:           0,
      answerCounts:             [],
    });
    expect(insights).toEqual([]);
  });

  const counts = (...answered: number[]): AnswerCount[] =>
    answered.map((n, i) => ({ fieldId: `f${i}`, label: `Question ${i + 1}`, answered: n }));
  const messages = (answerCounts: AnswerCount[]) =>
    generateFormInsightsSummary({ ...realisticStats, totalResponses: 50, answerCounts }).map((i) => i.message).join('\n');

  it('names the question submitters skip most, as skipped', () => {
    expect(messages(counts(50, 20, 45))).toContain('60% of people who submitted skipped "Question 2"');
  });

  it('never claims that people left at a question, which submitted responses cannot show', () => {
    expect(messages(counts(50, 20, 45))).not.toMatch(/largest drop-off|continue past/);
  });

  it('says nothing when almost everyone answers everything', () => {
    expect(messages(counts(50, 49, 45))).not.toContain('skipped');
  });
});
