import { describe, it, expect } from 'vitest';
import { DraftContentSchema, findPublishProblems, type DraftContent } from '@repo/shared';
import { TEMPLATES, applyTemplate, createQuestion, moveQuestion, relinkRules, removeQuestion, restoreQuestion } from './questions';

const empty: DraftContent = {
  title: 'Untitled Form', description: null, theme: 'minimal', themeSettings: { effect: true },
  thankYouTitle: 'Thank you!', thankYouMessage: 'Your response has been recorded.', fields: [],
};

function linked() {
  const source = createQuestion('single_select', { label: 'Coming?' });
  const dependent = createQuestion('number', {
    label: 'How many?',
    conditions: { action: 'show', match: 'all', rules: [{ sourceFieldId: source.id, operator: 'equals', value: 'Option 1' }] },
  });
  return { source, dependent, fields: [source, dependent] };
}

describe('templates', () => {
  it.each(TEMPLATES)('$name gives a form that saves and publishes as it is', (template) => {
    const content = applyTemplate(empty, template);
    expect(DraftContentSchema.safeParse(content).success).toBe(true);
    expect(findPublishProblems(content)).toEqual([]);
    expect(content.theme).toBe(template.theme);
  });

  it('keeps thank-you text the creator wrote', () => {
    const content = applyTemplate({ ...empty, thankYouMessage: 'Cheers, Sam' }, TEMPLATES[0]!);
    expect(content.thankYouMessage).toBe('Cheers, Sam');
    expect(content.thankYouTitle).toBe('Thank you!');
  });

  it('keeps a title the creator already chose', () => {
    expect(applyTemplate({ ...empty, title: 'My party' }, TEMPLATES[1]!).title).toBe('My party');
  });
});

describe('removing a question', () => {
  it('drops rules that pointed at it, so the draft still saves', () => {
    const { source, fields } = linked();
    const after = removeQuestion(fields, source.id);
    expect(after.fields[0]!.conditions).toBeNull();
    expect(DraftContentSchema.safeParse({ ...empty, fields: after.fields }).success).toBe(true);
  });

  it('undo puts the question, its place and the dependent rules back, keeping later edits', () => {
    const { source, fields } = linked();
    const { fields: after, removed } = removeQuestion(fields, source.id);
    const edited = after.map((f) => ({ ...f, label: 'How many people?' }));
    const restored = restoreQuestion(edited, removed!);
    expect(restored.map((f) => f.id)).toEqual(fields.map((f) => f.id));
    expect(restored[1]!.conditions).toEqual(fields[1]!.conditions);
    expect(restored[1]!.label).toBe('How many people?');
  });

  it('undo does not bring back a rule whose source has since been deleted', () => {
    const { source, dependent, fields } = linked();
    const first = removeQuestion(fields, dependent.id);
    const second = removeQuestion(first.fields, source.id);
    const restored = restoreQuestion(second.fields, first.removed!);
    expect(restored[0]!.conditions).toBeNull();
  });
});

describe('moveQuestion', () => {
  it('moves within bounds and ignores moves past either end', () => {
    const fields = [createQuestion('date'), createQuestion('email'), createQuestion('number')];
    expect(moveQuestion(fields, fields[2]!.id, 0).map((f) => f.type)).toEqual(['number', 'date', 'email']);
    expect(moveQuestion(fields, fields[0]!.id, -1)).toBe(fields);
    expect(moveQuestion(fields, fields[2]!.id, 3)).toBe(fields);
  });
});

describe('relinkRules', () => {
  const withOptions = (fields: DraftContent['fields'], options: string[]) =>
    fields.map((f, i) => (i === 0 ? { ...f, config: { options } } : f));

  it('carries a rule along with the option it matched', () => {
    const { source, fields } = linked();
    const edited = withOptions(fields, ['Yes', 'Option 2']);
    expect(relinkRules(edited, source.id, 'Option 1', 'Yes')[1]!.conditions!.rules[0]!.value).toBe('Yes');
  });

  it('leaves the rule alone when the new text is another option, or the old one still exists', () => {
    const { source, fields } = linked();
    const collided = withOptions(fields, ['Option 2', 'Option 2']);
    expect(relinkRules(collided, source.id, 'Option 1', 'Option 2')).toBe(collided);
    const twin = withOptions(fields, ['Other', 'Option 1']);
    expect(relinkRules(twin, source.id, 'Option 1', 'Other')).toBe(twin);
  });
});
