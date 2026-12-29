import { and, asc, count, desc, eq, gte, isNull, lt } from 'drizzle-orm';
import { fields, forms, formVisits } from '@repo/db/schema';
import type { DropoffInsights, RecordVisit } from '@repo/shared';
import { db } from '../../common/db/index';
import { WORDING_LIMIT, summarizeVisits, type Visit, type VisitStep } from './dropoff';

const DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 90;
/** New visits one form accepts in a day, so a script cannot bury the real ones. */
const DAILY_VISIT_LIMIT = 2000;
/** Most visits summarised at once, newest first. */
const VIEW_LIMIT = 5000;

const startOfDay = (date: Date) => new Date(Math.floor(date.getTime() / DAY) * DAY);

const liveQuestions = (formId: string) =>
  db
    .select({ id: fields.id, label: fields.label })
    .from(fields)
    .where(and(eq(fields.formId, formId), isNull(fields.retiredAt)))
    .orderBy(asc(fields.order));

// Nothing older than the window is ever shown, so it is not kept. The API only
// runs inside requests, so pruning happens in the ones that touch a form.
const prune = (formId: string, now: Date) =>
  db.delete(formVisits).where(and(eq(formVisits.formId, formId), lt(formVisits.createdAt, new Date(now.getTime() - WINDOW_DAYS * DAY))));

/**
 * Reports can arrive out of order, and a reload starts counting again, so
 * each question keeps its longest time and its first wording.
 */
export function mergeSteps(stored: VisitStep[], reported: VisitStep[]): VisitStep[] {
  const merged = new Map(stored.map((s) => [s.fieldId, s]));
  for (const step of reported) {
    const before = merged.get(step.fieldId);
    merged.set(step.fieldId, before ? { ...before, ms: Math.max(before.ms, step.ms) } : step);
  }
  return [...merged.values()];
}

/**
 * Stores (or updates) one anonymous visit to a published form. Questions that
 * are no longer on the form are ignored rather than refused: a form can be
 * edited while someone is filling it in.
 */
export async function recordVisit(report: RecordVisit): Promise<void> {
  const [form] = await db
    .select({ id: forms.id, status: forms.status })
    .from(forms)
    .where(eq(forms.slug, report.slug))
    .limit(1);
  if (!form || form.status !== 'published') return;

  const labels = new Map((await liveQuestions(form.id)).map((q) => [q.id, q.label.slice(0, WORDING_LIMIT)]));
  const reported: VisitStep[] = report.steps
    .filter((s) => labels.has(s.fieldId))
    .map((s) => ({ ...s, wording: labels.get(s.fieldId)! }));

  const [existing] = await db.select({ steps: formVisits.steps }).from(formVisits).where(eq(formVisits.id, report.visitId)).limit(1);
  const now = new Date();
  if (!existing) {
    if (reported.length === 0) return;
    await prune(form.id, now);
    const [today] = await db
      .select({ visits: count() })
      .from(formVisits)
      .where(and(eq(formVisits.formId, form.id), gte(formVisits.createdAt, startOfDay(now))));
    if ((today?.visits ?? 0) >= DAILY_VISIT_LIMIT) return;
  }

  const values = {
    steps: mergeSteps((existing?.steps ?? []) as VisitStep[], reported),
    submitted: report.submitted,
    // A submitted visit no longer needs a time of day (see the schema).
    updatedAt: report.submitted ? startOfDay(now) : now,
  };
  await db
    .insert(formVisits)
    .values({ id: report.visitId, formId: form.id, createdAt: startOfDay(now), ...values })
    // Never touch a row of another form, and never reopen a submitted visit.
    .onConflictDoUpdate({
      target: formVisits.id,
      set: values,
      setWhere: and(eq(formVisits.formId, form.id), eq(formVisits.submitted, false)),
    });
}

/** Where respondents hesitate or leave, over the last 90 days. */
export async function getDropoffInsights(formId: string): Promise<DropoffInsights> {
  const now = new Date();
  await prune(formId, now);
  const rows = await db
    .select()
    .from(formVisits)
    .where(eq(formVisits.formId, formId))
    .orderBy(desc(formVisits.createdAt))
    .limit(VIEW_LIMIT);
  return summarizeVisits(rows as unknown as Visit[], await liveQuestions(formId), now);
}
