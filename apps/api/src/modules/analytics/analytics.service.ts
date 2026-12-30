import { eq, sql, count, and, gte, lt, inArray, isNull } from 'drizzle-orm';
import { db } from '../../common/db/index';
import { logger } from '../../common/logger';
import { forms, fields, responses, responseAnswers } from '@repo/db/schema';
import type { AnswerCount, FormInsight, FormStats, FormAnalyticsStats, OptionBreakdown } from '@repo/shared';

// Analytics Aggregation Pipeline:
// Raw responses → field-level aggregation → health scoring →
// insight generation → client delivery via tRPC.

/**
 * Computes a 0-100 health score for a form from three signals: completion rate
 * (50%), response velocity (35%) and share of questions answered (15%).
 *
 * Drop-off is not one of them. It needs visit records, which a form may not have
 * yet; the Drop-off tab reports it with its uncertainty instead.
 */
export function computeFormHealthScore(stats: FormStats): number | null {
  if (stats.completionRate === 0 && stats.recentResponses === 0 && stats.previousResponses === 0) {
    return null;
  }

  const weights = {
    completion:  0.50,
    velocity:    0.35,
    engagement:  0.15,
  };

  const completionScore  = Math.min(stats.completionRate * 100, 100);
  const velocityScore    = Math.min(
    (stats.recentResponses / Math.max(stats.previousResponses, 1)) * 50,
    100
  );
  const engagementScore = Math.min(
    (stats.avgFieldsAnswered / Math.max(stats.totalFields, 1)) * 100,
    100
  );

  return Math.round(
    completionScore  * weights.completion  +
    velocityScore    * weights.velocity    +
    engagementScore  * weights.engagement
  );
}

/**
 * How many submitted responses answered each question. Questions with logic are
 * left out: not everyone is shown them, so a low count would not mean "skipped".
 */
export async function getAnswerCounts(formId: string): Promise<AnswerCount[]> {
  return db
    .select({ fieldId: fields.id, label: fields.label, answered: count(responseAnswers.id) })
    .from(fields)
    .leftJoin(responseAnswers, and(
      eq(responseAnswers.fieldId, fields.id),
      // Typed and then cleared: stored, but not an answer.
      sql`${responseAnswers.value} NOT IN ('""'::jsonb, '[]'::jsonb)`,
    ))
    .where(and(eq(fields.formId, formId), isNull(fields.retiredAt), isNull(fields.conditions)))
    .groupBy(fields.id, fields.label, fields.order)
    .orderBy(fields.order);
}

/**
 * Rule-based pattern matching that generates natural-language insights.
 */
export function generateFormInsightsSummary(stats: FormAnalyticsStats): FormInsight[] {
  const insights: FormInsight[] = [];
  const score = computeFormHealthScore(stats);

  // Too little data to say anything. The Insights panel shows its own empty
  // state; the health panel already explains the missing score.
  if (score === null) return [];

  if (stats.recentResponses > stats.previousResponses * 2) {
    insights.push({
      type:    'positive',
      icon:    'trending-up',
      message: 'Response rate doubled in the last 7 days — your form is gaining traction.',
    });
  } else if (stats.recentResponses < stats.previousResponses * 0.5 && stats.previousResponses > 5) {
    insights.push({
      type:    'warning',
      icon:    'trending-down',
      message: 'Response rate dropped by more than 50% compared to last week. Consider resharing.',
    });
  }

  // Submitted responses only show what was skipped, never who gave up.
  const mostSkipped = [...stats.answerCounts].sort((a, b) => a.answered - b.answered)[0];
  if (mostSkipped && stats.totalResponses > 10) {
    const skipped = Math.round((1 - mostSkipped.answered / stats.totalResponses) * 100);
    if (skipped >= 30) {
      insights.push({
        type:    'neutral',
        icon:    'info',
        message: `${skipped}% of people who submitted skipped "${mostSkipped.label}". If you don't need it, consider removing it.`,
      });
    }
  }

  if (stats.completionRate < 0.4 && stats.totalResponses > 10) {
    insights.push({
      type:    'warning',
      icon:    'activity',
      message: `Completion rate is ${Math.round(stats.completionRate * 100)}%. Forms with fewer required fields typically see higher completion.`,
    });
  }

  if (score >= 80) {
    insights.push({
      type:    'positive',
      icon:    'zap',
      message: `Form health is excellent (${score}/100). Respondents are engaging well.`,
    });
  } else if (score < 50) {
    insights.push({
      type:    'warning',
      icon:    'alert-circle',
      message: `Form health is low (${score}/100). See the Drop-off tab for where people leave.`,
    });
  } else {
    insights.push({
      type:    'neutral',
      icon:    'info',
      message: `Form health score: ${score}/100. Room for improvement in completion rate.`,
    });
  }

  return insights;
}

/**
 * Analyzes recent submissions for coordinated spam patterns.
 */
export async function detectSpamSubmissionCluster(
  formId: string,
  newSubmission: {
    ipAddress?: string;
    answers: { value: string | string[] }[];
  }
): Promise<{ isSpam: boolean; confidence: number; reason?: string }> {
  if (!newSubmission.ipAddress) {
    return { isSpam: false, confidence: 0 };
  }

  if (newSubmission.ipAddress.includes(':')) {
    return { isSpam: false, confidence: 0 };
  }

  const subnet = newSubmission.ipAddress.split('.').slice(0, 3).join('.');
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  const subnetResult = await db.execute(sql`
    SELECT COUNT(*) AS cnt
    FROM responses
    WHERE form_id = ${formId}
      AND ip_address LIKE ${subnet + '.%'}
      AND created_at > ${fiveMinutesAgo.toISOString()}
  `);

  const subnetCount = Number(
    (subnetResult.rows[0] as { cnt: string } | undefined)?.cnt ?? 0
  );

  if (subnetCount > 10) {
    return {
      isSpam:     true,
      confidence: 0.9,
      reason:     `Subnet ${subnet}.0/24 sent ${subnetCount} submissions in 5 minutes`,
    };
  }

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentResult = await db.execute(sql`
    SELECT COUNT(*) AS cnt
    FROM responses
    WHERE form_id = ${formId}
      AND created_at > ${oneHourAgo.toISOString()}
  `);
  const recentCount = Number(
    (recentResult.rows[0] as { cnt: string } | undefined)?.cnt ?? 0
  );

  if (recentCount > 50) {
    return {
      isSpam:     true,
      confidence: 0.7,
      reason:     `${recentCount} submissions in the last hour — velocity spike detected`,
    };
  }

  return { isSpam: false, confidence: 0 };
}

/**
 * Computes full FormAnalyticsStats from DB for a given form.
 * Called by formStats, healthScore, and insights procedures.
 */
export async function getFormStats(formId: string): Promise<FormAnalyticsStats> {
  const [form] = await db
    .select({ responseCount: forms.responseCount, viewCount: forms.viewCount })
    .from(forms)
    .where(eq(forms.id, formId));

  const totalResponses = form?.responseCount ?? 0;
  const viewCount      = form?.viewCount     ?? 0;

  const now          = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7  * 24 * 60 * 60 * 1000);
  const fourteenAgo  = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [recentResult, prevResult] = await Promise.all([
    db.select({ count: count() }).from(responses)
      .where(and(eq(responses.formId, formId), gte(responses.createdAt, sevenDaysAgo))),
    db.select({ count: count() }).from(responses)
      .where(and(
        eq(responses.formId, formId),
        gte(responses.createdAt, fourteenAgo),
        lt(responses.createdAt, sevenDaysAgo)
      )),
  ]);

  const recentResponses   = recentResult[0]?.count   ?? 0;
  const previousResponses = prevResult[0]?.count     ?? 0;

  const [totalFieldsResult, unconditionalResult] = await Promise.all([
    db
      .select({ count: count() })
      .from(fields)
      .where(and(eq(fields.formId, formId), isNull(fields.retiredAt))),
    db.execute(sql`
      SELECT COUNT(*)::int AS cnt
      FROM fields
      WHERE form_id = ${formId}
        AND retired_at IS NULL
        AND conditions IS NULL
    `),
  ]);
  const totalFields = totalFieldsResult[0]?.count ?? 0;
  const totalUnconditionalFields = Number(
    (unconditionalResult.rows[0] as { cnt: number } | undefined)?.cnt ?? 0
  );

  let avgFieldsAnswered = 0;
  try {
    const avgResult = await db.execute(sql`
      SELECT COALESCE(AVG(answer_count), 0) AS avg_fields
      FROM (
        SELECT response_id, COUNT(*) AS answer_count
        FROM response_answers ra
        JOIN responses r ON r.id = ra.response_id
        JOIN fields f ON f.id = ra.field_id AND f.retired_at IS NULL
        WHERE r.form_id = ${formId}
        GROUP BY response_id
      ) subq
    `);
    avgFieldsAnswered = Number(
      (avgResult.rows[0] as { avg_fields: string } | undefined)?.avg_fields ?? 0
    );
  } catch (err) {
    logger.error({ err, formId }, '[analytics] getFormStats avgFields SQL failed');
  }

  const completionRate = viewCount > 0 ? Math.min(totalResponses / viewCount, 1) : 0;
  const answerCounts   = await getAnswerCounts(formId);

  return {
    totalResponses,
    completionRate,
    recentResponses,
    previousResponses,
    avgFieldsAnswered,
    totalFields,
    totalUnconditionalFields,
    answerCounts,
  };
}

/**
 * Time-series response counts bucketed by day / week / month.
 * Utilizing Postgres CTEs and SQL Window Functions for adaptive time-series bucketing.
 */
export async function getTimeSeries(opts: {
  formId:      string;
  granularity: 'day' | 'week' | 'month';
  startDate?:  string;
  endDate?:    string;
}): Promise<{ date: string; count: number }[]> {
  const { formId, granularity, startDate, endDate } = opts;
  const trunc = granularity === 'day' ? 'day' : granularity === 'week' ? 'week' : 'month';
  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end   = endDate   ? new Date(endDate)   : new Date();

  try {
    /*
     * Postgres strict mode rejects grouping by a DATE_TRUNC expression directly.
     * We use a CTE so the outer query groups by a plain column reference —
     * guaranteed to satisfy strict mode regardless of parameter interpolation.
     */
    const result = await db.execute(sql`
      WITH bucketed AS (
        SELECT DATE_TRUNC(${trunc}, created_at)::date::text AS date
        FROM responses
        WHERE form_id    = ${formId}
          AND created_at >= ${start.toISOString()}
          AND created_at <  ${end.toISOString()}
      )
      SELECT date, COUNT(*)::int AS count
      FROM bucketed
      GROUP BY date
      ORDER BY date
    `);

    return result.rows as { date: string; count: number }[];
  } catch (err) {
    logger.error({ err, formId, granularity }, '[analytics] getTimeSeries SQL failed');
    return [];
  }
}

/**
 * Per-option response counts for select / multi-select / dropdown /
 * checkbox / rating fields. Returns one OptionBreakdown per eligible
 * field, with each configured option (or "Other" for free-form answers
 * not in the option set) and its count.
 *
 * For checkbox fields, counts "true" vs "false" responses.
 * For rating fields, counts 1..max (default 5) responses.
 * For multi_select, each answer is an array — every selected option
 * is counted once per respondent who picked it.
 */
export async function getFieldOptionBreakdowns(formId: string): Promise<OptionBreakdown[]> {
  const eligibleTypes = [
    'single_select', 'multi_select', 'dropdown', 'checkbox', 'rating',
  ] as const;

  const formFields = await db
    .select({
      id:     fields.id,
      label:  fields.label,
      type:   fields.type,
      config: fields.config,
    })
    .from(fields)
    .where(and(eq(fields.formId, formId), isNull(fields.retiredAt), inArray(fields.type, [...eligibleTypes])))
    .orderBy(fields.order);

  if (formFields.length === 0) return [];

  const fieldIds = formFields.map((f) => f.id);

  const answerRows = await db
    .select({ fieldId: responseAnswers.fieldId, value: responseAnswers.value })
    .from(responseAnswers)
    .where(inArray(responseAnswers.fieldId, fieldIds));

  const countsByField = new Map<string, Map<string, number>>();
  for (const row of answerRows) {
    let perField = countsByField.get(row.fieldId);
    if (!perField) {
      perField = new Map();
      countsByField.set(row.fieldId, perField);
    }

    const raw = row.value;
    if (Array.isArray(raw)) {
      for (const v of raw) {
        const key = String(v);
        perField.set(key, (perField.get(key) ?? 0) + 1);
      }
    } else {
      const key = String(raw);
      perField.set(key, (perField.get(key) ?? 0) + 1);
    }
  }

  return formFields.map((f) => {
    const config = (f.config ?? {}) as Record<string, unknown>;
    const perField = countsByField.get(f.id) ?? new Map<string, number>();

    let definedOptions: string[] = [];
    if (f.type === 'checkbox') {
      definedOptions = ['true', 'false'];
    } else if (f.type === 'rating') {
      const max = typeof config.max === 'number' ? config.max : 5;
      definedOptions = Array.from({ length: max }, (_, i) => String(i + 1));
    } else if (Array.isArray(config.options)) {
      definedOptions = (config.options as unknown[]).map((o) => String(o));
    }

    const seenKeys = new Set(perField.keys());
    const otherKeys = [...seenKeys].filter((k) => !definedOptions.includes(k));

    const options = [
      ...definedOptions.map((value) => ({ value, count: perField.get(value) ?? 0 })),
      ...otherKeys.map((value) => ({ value, count: perField.get(value) ?? 0 })),
    ].filter((o) => o.count > 0 || definedOptions.includes(o.value));

    return {
      fieldId:    f.id,
      fieldLabel: f.label,
      fieldType:  f.type,
      options,
    };
  });
}
