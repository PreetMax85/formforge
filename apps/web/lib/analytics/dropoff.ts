import type { DropoffInsights, QuestionDropoff } from '@repo/shared';

/** Fewer people than this leaving one question could easily be chance. */
export const CLEAR_LOSS = 5;

export interface DropoffVerdict {
  headline: string;
  /** The question to point at, only when the numbers support naming one. */
  worst: QuestionDropoff | null;
  /** Too few visits for any number here to mean much. */
  small: boolean;
}

/** One reading of the visit records, shared by Overview and the Drop-off tab so they always agree. */
export function readDropoff(data: DropoffInsights): DropoffVerdict {
  const small = data.visits < data.minimumVisits;
  const leader = data.questions.find((q) => q.fieldId === data.worstFieldId);
  const worst = leader && !small && leader.left >= CLEAR_LOSS ? leader : null;
  const headline =
    !data.questions.some((q) => q.left > 0) ? 'Nobody has left partway yet.'
    : small ? 'Too early to name a problem question.'
    : !worst ? 'No question stands out yet.'
    : `Question ${worst.number} loses the most people: “${worst.label || 'Untitled question'}”`;
  return { headline, worst, small };
}
