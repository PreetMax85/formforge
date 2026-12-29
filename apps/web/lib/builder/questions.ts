import {
  AlignLeft, Calendar, CheckSquare, ChevronDown, CircleDot, Hash, ListChecks, Mail, Star, TextCursorInput,
  type LucideIcon,
} from 'lucide-react';
import type { DraftContent, DraftField } from '@repo/shared';

export type QuestionType = DraftField['type'];

export interface QuestionKind {
  type:  QuestionType;
  label: string;
  hint:  string;
  icon:  LucideIcon;
}

/** Every question type, grouped the way the add menu shows them. */
export const QUESTION_GROUPS: readonly { title: string; kinds: readonly QuestionKind[] }[] = [
  {
    title: 'Text',
    kinds: [
      { type: 'short_text', label: 'Short text', hint: 'A name or a one-line answer', icon: TextCursorInput },
      { type: 'long_text',  label: 'Long text',  hint: 'Room for a few sentences',    icon: AlignLeft },
      { type: 'email',      label: 'Email',      hint: 'Checked to look like an address', icon: Mail },
    ],
  },
  {
    title: 'Choice',
    kinds: [
      { type: 'single_select', label: 'Single choice',   hint: 'Pick exactly one',            icon: CircleDot },
      { type: 'multi_select',  label: 'Multiple choice', hint: 'Pick any that apply',         icon: ListChecks },
      { type: 'dropdown',      label: 'Dropdown',        hint: 'One from a long list',        icon: ChevronDown },
      { type: 'checkbox',      label: 'Checkbox',        hint: 'A single yes, like consent',  icon: CheckSquare },
    ],
  },
  {
    title: 'Other',
    kinds: [
      { type: 'rating', label: 'Rating', hint: 'Stars out of 5 or 10', icon: Star },
      { type: 'number', label: 'Number', hint: 'An age, a count, a budget', icon: Hash },
      { type: 'date',   label: 'Date',   hint: 'Pick a day on a calendar',  icon: Calendar },
    ],
  },
];

const KINDS = QUESTION_GROUPS.flatMap((g) => g.kinds);

export function questionKind(type: QuestionType): QuestionKind {
  return KINDS.find((k) => k.type === type)!;
}

export function isChoiceType(type: QuestionType): boolean {
  return type === 'single_select' || type === 'multi_select' || type === 'dropdown';
}

/** The options of a choice question, ignoring anything malformed in its config. */
export function optionsOf(field: DraftField): string[] {
  const options = field.config.options;
  return Array.isArray(options) ? options.filter((o): o is string => typeof o === 'string') : [];
}

/** A new, empty question. Its label stays blank so the creator writes their own. */
export function createQuestion(type: QuestionType, patch: Partial<DraftField> = {}): DraftField {
  const config: Record<string, unknown> = {};
  if (type === 'rating') config.max = 5;
  if (isChoiceType(type)) config.options = ['Option 1', 'Option 2'];
  return {
    id: crypto.randomUUID(), type, label: '', placeholder: null, description: null,
    required: false, config, conditions: null, ...patch,
  };
}

export function insertQuestion(fields: DraftField[], question: DraftField, index: number): DraftField[] {
  return [...fields.slice(0, index), question, ...fields.slice(index)];
}

export function updateQuestion(fields: DraftField[], id: string, patch: Partial<DraftField>): DraftField[] {
  return fields.map((f) => (f.id === id ? { ...f, ...patch } : f));
}

/**
 * Keeps logic rules pointing at an option after its text changed from `before`
 * to `after`, so fixing a typo does not silently break "show this when …".
 * Does nothing when either text is empty or shared with another option.
 */
export function relinkRules(fields: DraftField[], id: string, before: string, after: string): DraftField[] {
  const source = fields.find((f) => f.id === id);
  if (!source || before === after || before === '' || after === '') return fields;
  const options = optionsOf(source);
  if (options.includes(before) || options.filter((o) => o === after).length !== 1) return fields;
  return fields.map((f) => {
    if (!f.conditions?.rules.some((r) => r.sourceFieldId === id && r.value === before)) return f;
    const rules = f.conditions.rules.map((r) => (r.sourceFieldId === id && r.value === before ? { ...r, value: after } : r));
    return { ...f, conditions: { ...f.conditions, rules } };
  });
}

export function moveQuestion(fields: DraftField[], id: string, to: number): DraftField[] {
  const from = fields.findIndex((f) => f.id === id);
  if (from === -1 || to < 0 || to >= fields.length || to === from) return fields;
  const rest = fields.filter((f) => f.id !== id);
  return insertQuestion(rest, fields[from]!, to);
}

export interface RemovedQuestion {
  field: DraftField;
  index: number;
  /** Logic of other questions as it was, for those that pointed at the removed one. */
  logic: Map<string, DraftField['conditions']>;
}

/**
 * Removes a question and any rule that depended on it: a rule pointing at a
 * missing question would make every later save fail.
 */
export function removeQuestion(fields: DraftField[], id: string): { fields: DraftField[]; removed: RemovedQuestion | null } {
  const index = fields.findIndex((f) => f.id === id);
  if (index === -1) return { fields, removed: null };
  const logic = new Map<string, DraftField['conditions']>();
  const next = fields
    .filter((f) => f.id !== id)
    .map((f) => {
      if (!f.conditions?.rules.some((r) => r.sourceFieldId === id)) return f;
      logic.set(f.id, f.conditions);
      const rules = f.conditions.rules.filter((r) => r.sourceFieldId !== id);
      return { ...f, conditions: rules.length ? { ...f.conditions, rules } : null };
    });
  return { fields: next, removed: { field: fields[index]!, index, logic } };
}

/** Undoes `removeQuestion`, on top of whatever has been edited since. */
export function restoreQuestion(fields: DraftField[], removed: RemovedQuestion): DraftField[] {
  if (fields.some((f) => f.id === removed.field.id)) return fields;
  const ids = new Set([...fields.map((f) => f.id), removed.field.id]);
  // A question the removed one depended on may have gone meanwhile.
  const rules = removed.field.conditions?.rules.filter((r) => ids.has(r.sourceFieldId)) ?? [];
  const field = {
    ...removed.field,
    conditions: removed.field.conditions && rules.length ? { ...removed.field.conditions, rules } : null,
  };
  const relinked = fields.map((f) => {
    const before = removed.logic.get(f.id);
    if (!before) return f;
    return { ...f, conditions: { ...before, rules: before.rules.filter((r) => ids.has(r.sourceFieldId)) } };
  });
  return insertQuestion(relinked, field, Math.min(removed.index, relinked.length));
}

export interface Template {
  id:          'feedback' | 'rsvp';
  name:        string;
  description: string;
  theme:       DraftContent['theme'];
  build(): Pick<DraftContent, 'title' | 'description' | 'thankYouTitle' | 'thankYouMessage' | 'fields'>;
}

export const TEMPLATES: readonly Template[] = [
  {
    id: 'feedback', name: 'Feedback', description: 'A rating, two questions and an optional follow-up', theme: 'aura',
    build: () => ({
      title: 'How did we do?',
      description: 'Four quick questions. It takes about a minute.',
      thankYouTitle: 'Thank you!',
      thankYouMessage: 'We read every answer.',
      fields: [
        createQuestion('rating', { label: 'How was your experience overall?', required: true }),
        createQuestion('single_select', { label: 'What stood out most?', config: { options: ['The people', 'The content', 'The venue', 'Something else'] } }),
        createQuestion('long_text', { label: 'What should we do differently next time?' }),
        createQuestion('email', { label: 'Want a reply? Leave your email' }),
      ],
    }),
  },
  {
    id: 'rsvp', name: 'RSVP', description: 'Who is coming, how many, and any notes', theme: 'stage',
    build: () => {
      const attending = createQuestion('single_select', { label: 'Will you be there?', required: true, config: { options: ['Yes, count me in', 'Sorry, I cannot make it'] } });
      return {
        title: 'You are invited',
        description: 'Saturday evening. Let us know by Wednesday.',
        thankYouTitle: 'Got it!',
        thankYouMessage: 'See you soon.',
        fields: [
          createQuestion('short_text', { label: 'Your name', required: true }),
          attending,
          createQuestion('number', {
            label: 'How many people, including you?', config: { min: 1, max: 10 },
            conditions: { action: 'show', match: 'all', rules: [{ sourceFieldId: attending.id, operator: 'equals', value: 'Yes, count me in' }] },
          }),
          createQuestion('long_text', { label: 'Anything we should know?', placeholder: 'Food allergies, arrival time' }),
        ],
      };
    },
  },
];

/** Fills an empty form from a template, keeping text the creator already wrote. */
export function applyTemplate(content: DraftContent, template: Template): DraftContent {
  const built = template.build();
  const untitled = content.title.trim() === '' || content.title === 'Untitled Form';
  // Thank-you text the creator wrote stays; the database defaults do not count.
  const own = (text: string | null, standard: string) => (text && text !== standard ? text : null);
  return {
    ...content,
    theme: template.theme,
    themeSettings: { effect: true },
    title: untitled ? built.title : content.title,
    description: content.description || built.description,
    thankYouTitle: own(content.thankYouTitle, 'Thank you!') ?? built.thankYouTitle,
    thankYouMessage: own(content.thankYouMessage, 'Your response has been recorded.') ?? built.thankYouMessage,
    fields: built.fields,
  };
}
