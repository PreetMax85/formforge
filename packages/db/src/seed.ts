import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { inArray } from 'drizzle-orm';
import { db } from './index';
import { users, forms, formDrafts, formVisits, fields, responses, responseAnswers } from './schema/index';

/*
 * Sample data for the demo account: three published forms, 250 invented
 * responses each, and 120 invented visits each for the Drop-off tab.
 * Running it again replaces the demo account and everything it owns.
 */

const DEMO_USER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'demo@formforge.jdevs.codes',
  name: 'Demo Creator',
};

const DAY = 24 * 60 * 60 * 1000;
const RESPONSES_PER_FORM = 250;
const VISITS_PER_FORM = 120;
/** Fixed publish date for the seeded forms, so seed data stays deterministic. */
const PUBLISHED_AT = new Date('2026-01-01T00:00:00Z');

/** Accounts earlier versions of this script created. */
const OLD_EMAILS = ['demo@formforge.tech', 'admin@formforge.tech'];

type FieldRow = typeof fields.$inferInsert & { id: string; label: string };
type Answer = string | string[];

interface DemoForm {
  id: string;
  slug: string;
  theme: 'blossom' | 'aura' | 'stage';
  title: string;
  description: string;
  views: number;
  fields: FieldRow[];
  /** The answers of response number `n`, in field order. Null means skipped. */
  answers: (n: number) => (Answer | null)[];
  /** Out of 120 visits, how many end at each question. The rest submit. */
  leave: number[];
}

const pick = <T>(list: readonly T[], n: number): T => list[n % list.length]!;
/** Picks by share: `weights` add up to 10. */
const weighted = <T>(list: readonly T[], weights: readonly number[], n: number): T => {
  let slot = (n * 7) % 10;
  return list[weights.findIndex((w) => (slot -= w) < 0)]!;
};

const FIRST_NAMES = ['Aisha', 'Ben', 'Chloe', 'Daniel', 'Elena', 'Farid', 'Grace', 'Hiro', 'Isla', 'Jonas', 'Kavya', 'Liam', 'Mina'];
const LAST_INITIALS = ['A', 'B', 'C', 'D', 'G', 'H', 'K', 'L', 'M', 'P', 'R', 'S', 'T', 'W'];
const person = (n: number) => `${pick(FIRST_NAMES, n)} ${pick(LAST_INITIALS, n)}.`;
const email = (n: number) => `${pick(FIRST_NAMES, n).toLowerCase()}.${n}@example.com`;

const SESSIONS = ['Morning, 9 to 11', 'Late morning, 11 to 1', 'Afternoon, 1 to 3', 'Late afternoon, 3 to 5'];
const GARDEN_AREAS = ['Rose walk', 'Vegetable beds', 'Wildlife pond', 'Glasshouse'];
const GARDEN_QUESTIONS = [
  'How do you keep slugs off the hostas?',
  'When should I prune an old apple tree?',
  'What grows well in a shady corner?',
  'How do I start a pond without a pump?',
  'Which roses cope best with clay soil?',
];

const CLASS_GOALS = ['Better sleep', 'Less stress', 'More focus', 'Help with breathing', 'Time for myself', 'Meeting people'];
const EXPERIENCE = ['Never', 'Once or twice', 'Now and then', 'Most weeks', 'Every day'];

const SONGS = [
  'Paper Lanterns', 'Northbound', 'Slow Neon', 'Salt and Static', 'Kite Weather',
  'The Long Way Home', 'Copper Sky', 'Half a Mile', 'Tell the Tide', 'Last Bus Out',
];
const GIG_DATES = ['2027-06-18', '2027-06-19', '2027-07-02', '2027-07-03'];

const GARDEN_ID = '10000000-0000-4000-8000-000000000001';
const MEDITATION_ID = '10000000-0000-4000-8000-000000000002';
const GIG_ID = '10000000-0000-4000-8000-000000000003';

const DEMO_FORMS: DemoForm[] = [
  {
    id: GARDEN_ID, slug: 'spring-garden-open-day', theme: 'blossom', views: 412,
    title: 'Spring garden open day',
    description: 'Book a free place and tell us what you would like to see.',
    fields: [
      { id: 'f1000000-0000-4000-8000-000000000001', formId: GARDEN_ID, type: 'short_text', label: 'What is your name?', required: true, order: 1, config: {} },
      { id: 'f1000000-0000-4000-8000-000000000002', formId: GARDEN_ID, type: 'single_select', label: 'Which session suits you?', required: true, order: 2, config: { options: SESSIONS } },
      { id: 'f1000000-0000-4000-8000-000000000003', formId: GARDEN_ID, type: 'single_select', label: 'What would you like to see first?', required: true, order: 3, config: { options: GARDEN_AREAS } },
      { id: 'f1000000-0000-4000-8000-000000000004', formId: GARDEN_ID, type: 'rating', label: 'How confident a gardener are you?', required: true, order: 4, config: { max: 10 } },
      { id: 'f1000000-0000-4000-8000-000000000005', formId: GARDEN_ID, type: 'long_text', label: 'Anything you would like to ask our gardeners?', required: false, order: 5, config: {} },
      { id: 'f1000000-0000-4000-8000-000000000006', formId: GARDEN_ID, type: 'email', label: 'Where should we send your ticket?', required: false, order: 6, config: {} },
    ],
    answers: (n) => [
      person(n),
      weighted(SESSIONS, [2, 4, 3, 1], n),
      weighted(GARDEN_AREAS, [4, 2, 3, 1], n + Math.floor(n / 10)),
      String(pick([3, 5, 4, 6, 7, 2, 5, 8, 4, 6, 9], n)),
      n % 5 < 2 ? pick(GARDEN_QUESTIONS, Math.floor(n / 5)) : null,
      n % 8 === 0 ? null : email(n),
    ],
    leave: [6, 3, 4, 5, 19, 8],
  },
  {
    id: MEDITATION_ID, slug: 'evening-meditation-signup', theme: 'aura', views: 365,
    title: 'Evening meditation class',
    description: 'Six Tuesday evenings, for beginners and regulars alike.',
    fields: [
      { id: 'f2000000-0000-4000-8000-000000000001', formId: MEDITATION_ID, type: 'short_text', label: 'What should we call you?', required: true, order: 1, config: {} },
      { id: 'f2000000-0000-4000-8000-000000000002', formId: MEDITATION_ID, type: 'multi_select', label: 'What are you hoping to get from it?', required: true, order: 2, config: { options: CLASS_GOALS } },
      { id: 'f2000000-0000-4000-8000-000000000003', formId: MEDITATION_ID, type: 'single_select', label: 'How often do you meditate now?', required: true, order: 3, config: { options: EXPERIENCE } },
      { id: 'f2000000-0000-4000-8000-000000000004', formId: MEDITATION_ID, type: 'rating', label: 'How stressful has your month been?', required: true, order: 4, config: { max: 10 } },
      { id: 'f2000000-0000-4000-8000-000000000005', formId: MEDITATION_ID, type: 'checkbox', label: 'I can come to at least four of the six evenings', required: true, order: 5, config: {} },
      { id: 'f2000000-0000-4000-8000-000000000006', formId: MEDITATION_ID, type: 'email', label: 'Your email', required: false, order: 6, config: {} },
    ],
    answers: (n) => [
      pick(FIRST_NAMES, n),
      CLASS_GOALS.filter((_, i) => (n * (i + 3)) % (i + 2) === 0 || i === n % 6).slice(0, 3),
      weighted(EXPERIENCE, [4, 2, 2, 1, 1], n),
      String(pick([6, 7, 8, 5, 9, 7, 6, 8, 4, 10, 7], n)),
      'true',
      n % 10 === 0 ? null : email(n),
    ],
    leave: [4, 5, 3, 21, 7, 4],
  },
  {
    id: GIG_ID, slug: 'summer-gig-setlist-vote', theme: 'stage', views: 540,
    title: 'Summer gig: pick the opening song',
    description: 'You choose how the night starts.',
    fields: [
      { id: 'f3000000-0000-4000-8000-000000000001', formId: GIG_ID, type: 'short_text', label: 'Your name', required: true, order: 1, config: {} },
      { id: 'f3000000-0000-4000-8000-000000000002', formId: GIG_ID, type: 'dropdown', label: 'Which song should open the night?', required: true, order: 2, config: { options: SONGS } },
      { id: 'f3000000-0000-4000-8000-000000000003', formId: GIG_ID, type: 'number', label: 'How many of our gigs have you been to?', required: true, order: 3, config: { min: 0, max: 50 } },
      { id: 'f3000000-0000-4000-8000-000000000004', formId: GIG_ID, type: 'date', label: 'Which night are you coming?', required: true, order: 4, config: {} },
      { id: 'f3000000-0000-4000-8000-000000000005', formId: GIG_ID, type: 'short_text', label: 'Phone, in case the doors open late', required: false, order: 5, config: {} },
      { id: 'f3000000-0000-4000-8000-000000000006', formId: GIG_ID, type: 'email', label: 'Your email', required: false, order: 6, config: {} },
    ],
    answers: (n) => [
      person(n),
      pick(SONGS, Math.floor(((n * 37) % 100) ** 2 / 1000)),
      String(pick([0, 0, 1, 0, 2, 1, 0, 3, 0, 1, 5], n)),
      weighted(GIG_DATES, [2, 4, 1, 3], n),
      // 07700 900000 to 900999 is reserved for fiction, so it is nobody's phone.
      n % 3 === 0 ? `+44 7700 900${String(n).padStart(3, '0')}` : null,
      n % 7 === 0 ? null : email(n),
    ],
    leave: [5, 4, 3, 6, 26, 5],
  },
];

function draftContent(form: DemoForm) {
  return {
    title: form.title,
    description: form.description,
    theme: form.theme,
    themeSettings: { effect: true },
    thankYouTitle: 'Thank you!',
    thankYouMessage: 'Your response has been recorded.',
    fields: form.fields.map((f) => ({
      id: f.id, type: f.type, label: f.label, placeholder: null,
      description: null, required: f.required, config: f.config, conditions: null,
    })),
  };
}

/** Spreads rows over the last 28 days, a little busier recently. */
function daysAgo(n: number, total: number, now: number): Date {
  return new Date(now - Math.floor(28 * DAY * (n / total) ** 1.3) - (n % 12) * 60 * 60 * 1000);
}

function visitsFor(form: DemoForm, now: number): (typeof formVisits.$inferInsert)[] {
  // The question each visit ends at; those past the list submitted.
  const endings = form.leave.flatMap((people, question) => Array<number>(people).fill(question));
  return Array.from({ length: VISITS_PER_FORM }, (_, n) => {
    const last = endings[n];
    const day = new Date(Math.floor((now - (1 + (n % 28)) * DAY) / DAY) * DAY);
    return {
      id: randomUUID(),
      formId: form.id,
      submitted: last === undefined,
      steps: form.fields.slice(0, (last ?? form.fields.length - 1) + 1).map((f, i) => ({
        fieldId: f.id, wording: f.label, ms: 3000 + ((n * 713 + i * 1931) % 9000),
      })),
      createdAt: day,
      updatedAt: day,
    };
  });
}

async function seed() {
  const password = process.env.DEMO_PASSWORD ?? '';
  if (password.length < 16) {
    throw new Error('Set DEMO_PASSWORD (16 characters or more) in .env first. It is never committed.');
  }

  const now = Date.now();
  const passwordHash = await bcrypt.hash(password, 12);

  await db.transaction(async (tx) => {
    // Takes the account's sessions, forms, responses and visits with it.
    await tx.delete(users).where(inArray(users.email, [DEMO_USER.email, ...OLD_EMAILS]));
    await tx.insert(users).values({ ...DEMO_USER, passwordHash });

    for (const form of DEMO_FORMS) {
      await tx.insert(forms).values({
        id: form.id, creatorId: DEMO_USER.id, title: form.title, description: form.description,
        slug: form.slug, status: 'published', publishedAt: PUBLISHED_AT, visibility: 'public',
        theme: form.theme, responseCount: RESPONSES_PER_FORM, viewCount: form.views,
      });
      await tx.insert(fields).values(form.fields);
      // The draft mirrors what is published, so the builder opens without unpublished changes.
      await tx.insert(formDrafts).values({ formId: form.id, content: draftContent(form), revision: 1, publishedRevision: 1 });

      const rows = Array.from({ length: RESPONSES_PER_FORM }, (_, n) => {
        const at = daysAgo(n, RESPONSES_PER_FORM, now);
        return { id: randomUUID(), formId: form.id, submissionHash: `seed-${form.id}-${n}`, completedAt: at, createdAt: at };
      });
      await tx.insert(responses).values(rows);
      await tx.insert(responseAnswers).values(
        rows.flatMap(({ id }, n) =>
          form.answers(n).flatMap((value, i) => (value === null ? [] : [{ responseId: id, fieldId: form.fields[i]!.id, value }])),
        ),
      );
      await tx.insert(formVisits).values(visitsFor(form, now));
      console.log(`[SEED] ${form.title}: ${RESPONSES_PER_FORM} sample responses, ${VISITS_PER_FORM} sample visits`);
    }
  });
}

seed().then(
  () => process.exit(0),
  (err) => {
    console.error('[SEED] Failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
