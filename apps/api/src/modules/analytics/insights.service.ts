import { and, asc, desc, eq, gte, isNull, lt } from 'drizzle-orm';
import { fields, forms, formVisits } from '@repo/db/schema';
import type { DropoffInsights, RecordVisit } from '@repo/shared';
import { db } from '../../common/db/index';
import { summarizeVisits, type Visit, type VisitStep } from './dropoff';

const DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 90;
const WORDING_LIMIT = 200;

const liveQuestions = (formId: string) =>
  db
    .select({ id: fields.id, label: fields.label })
    .from(fields)
    .where(and(eq(fields.formId, formId), isNull(fields.retiredAt)))
    .orderBy(asc(fields.order));

/**
 * Stores (or updates) one anonymous visit to a published form. Anything that
 * does not match the live form is ignored rather than refused: a form can be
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
  if (!labels.has(report.lastFieldId)) return;

  const [existing] = await db.select({ steps: formVisits.steps }).from(formVisits).where(eq(formVisits.id, report.visitId)).limit(1);
  // The wording a visitor first saw stays with their visit.
  const seen = new Map(((existing?.steps ?? []) as VisitStep[]).map((s) => [s.fieldId, s.wording]));
  const steps: VisitStep[] = report.steps
    .filter((s) => labels.has(s.fieldId))
    .map((s) => ({ ...s, wording: seen.get(s.fieldId) ?? labels.get(s.fieldId)! }));

  const values = { steps, lastFieldId: report.lastFieldId, submitted: report.submitted, updatedAt: new Date() };
  await db
    .insert(formVisits)
    .values({ id: report.visitId, formId: form.id, ...values })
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
  const since = new Date(now.getTime() - WINDOW_DAYS * DAY);
  // Nothing older is ever shown, so it is not kept. The API only runs inside
  // requests, which makes this the place to prune.
  await db.delete(formVisits).where(and(eq(formVisits.formId, formId), lt(formVisits.createdAt, since)));
  const rows = await db
    .select()
    .from(formVisits)
    .where(and(eq(formVisits.formId, formId), gte(formVisits.createdAt, since)))
    .orderBy(desc(formVisits.createdAt))
    .limit(5000);
  return summarizeVisits(rows as unknown as Visit[], await liveQuestions(formId), now);
}
