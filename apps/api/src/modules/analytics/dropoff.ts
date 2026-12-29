import type { DropoffInsights, QuestionDropoff, WordingResult } from '@repo/shared';

/** A visit that has not moved for this long, unsubmitted, is over. */
export const QUIET_AFTER_MS = 30 * 60 * 1000;
export const MINIMUM_VISITS = 20;
/** How much of a question's text is kept with a visit. */
export const WORDING_LIMIT = 200;

export interface VisitStep { fieldId: string; ms: number; wording: string }

export interface Visit {
  steps: VisitStep[];
  submitted: boolean;
  updatedAt: Date;
}

/** Wilson score interval: a 95% range that stays sensible with very few visits. */
export function leaveRange(left: number, reached: number): { low: number; high: number } | null {
  if (reached === 0) return null;
  const z = 1.96;
  const p = left / reached;
  const scale = 1 + (z * z) / reached;
  const centre = p + (z * z) / (2 * reached);
  const spread = z * Math.sqrt((p * (1 - p)) / reached + (z * z) / (4 * reached * reached));
  return { low: Math.max(0, (centre - spread) / scale), high: Math.min(1, (centre + spread) / scale) };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

/** Turns raw visits into per-question drop-off for the questions as they are now. */
export function summarizeVisits(
  visits: Visit[],
  questions: { id: string; label: string }[],
  now: Date,
): DropoffInsights {
  const over = visits.filter((v) => v.submitted || now.getTime() - v.updatedAt.getTime() >= QUIET_AFTER_MS);

  // Someone left at the furthest question they reached that still exists. (A
  // reload restarts the form at the top, so "last on screen" would mislead.)
  const ids = new Set(questions.map((q) => q.id));
  const leftAt = new Map(over.filter((v) => !v.submitted).map((v) => [v, [...v.steps].reverse().find((s) => ids.has(s.fieldId))?.fieldId]));

  const rows: QuestionDropoff[] = questions.map((question, index) => {
    const current: WordingResult = { reached: 0, left: 0 };
    const earlier: WordingResult = { reached: 0, left: 0 };
    const times: number[] = [];
    for (const visit of over) {
      const step = visit.steps.find((s) => s.fieldId === question.id);
      if (!step) continue;
      // A reworded question is counted apart, so the two can be compared.
      const bucket = step.wording === question.label.slice(0, WORDING_LIMIT) ? current : earlier;
      bucket.reached += 1;
      if (leftAt.get(visit) === question.id) bucket.left += 1;
      if (bucket === current && step.ms > 0) times.push(step.ms);
    }
    return {
      fieldId: question.id,
      label: question.label,
      number: index + 1,
      ...current,
      leaveRange: leaveRange(current.left, current.reached),
      medianMs: median(times),
      earlier: earlier.reached > 0 ? earlier : null,
    };
  });

  // Most people lost; between equals, the larger share of those who got there.
  // An exact tie names nobody.
  const [first, second] = rows
    .filter((r) => r.left > 0)
    .sort((x, y) => y.left - x.left || y.left / y.reached - x.left / x.reached);
  const worst = first && (!second || second.left !== first.left || second.reached !== first.reached) ? first : undefined;

  return {
    visits: over.length,
    submitted: over.filter((v) => v.submitted).length,
    inProgress: visits.length - over.length,
    minimumVisits: MINIMUM_VISITS,
    worstFieldId: worst?.fieldId ?? null,
    questions: rows,
  };
}
