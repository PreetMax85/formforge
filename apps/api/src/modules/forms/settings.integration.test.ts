import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';

const run = describe.skipIf(!process.env.TEST_DATABASE_URL);

run('form settings and response pages (Neon branch)', { timeout: 30_000 }, async () => {
  const { db, closeDb } = await import('../../common/db/index');
  const { users, forms, fields, responses, responseAnswers } = await import('@repo/db/schema');
  const { updateForm } = await import('./forms.service');
  const { listResponses } = await import('../responses/responses.service');
  const { getAnswerCounts } = await import('../analytics/analytics.service');

  const userId = randomUUID();
  const formId = randomUUID();

  beforeAll(async () => {
    await db.insert(users).values({ id: userId, email: `${userId}@test.local`, name: 'Test', passwordHash: 'x' });
    await db.insert(forms).values({ id: formId, creatorId: userId, title: 'T', slug: `s-${formId.slice(0, 8)}` });
  });

  afterAll(async () => {
    await db.delete(users).where(eq(users.id, userId)); // cascades to the form and its responses
    await closeDb();
  });

  it('removes a response limit and an expiry date', async () => {
    await updateForm(formId, { maxResponses: 5, expiresAt: '2027-01-10T12:30:00.000Z' }, userId);
    const cleared = await updateForm(formId, { maxResponses: null, expiresAt: null }, userId);
    expect(cleared).toMatchObject({ maxResponses: null, expiresAt: null });
  });

  it('lists every response when several arrive within one millisecond', async () => {
    await db.insert(responses).values(
      Array.from({ length: 7 }, (_, i) => ({
        formId,
        submissionHash: randomUUID(),
        createdAt: sql`timestamp '2026-12-30 10:00:00.123' + ${i * 100} * interval '1 microsecond'`,
      })),
    );
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await listResponses(formId, userId, { limit: 2, cursor });
      seen.push(...page.items.map((r) => r.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect(new Set(seen).size).toBe(7);
    expect(seen).toHaveLength(7);
  });

  it('does not count an answer that was typed and then cleared', async () => {
    const fieldId = randomUUID();
    await db.insert(fields).values({ id: fieldId, formId, type: 'multi_select', label: 'Q', order: 1 });
    const values = [['Tea'], [], ''];
    const rows = await db.insert(responses).values(values.map(() => ({ formId, submissionHash: randomUUID() }))).returning({ id: responses.id });
    await db.insert(responseAnswers).values(rows.map((r, i) => ({ responseId: r.id, fieldId, value: values[i] })));
    expect(await getAnswerCounts(formId)).toEqual([{ fieldId, label: 'Q', answered: 1 }]);
  });
});
