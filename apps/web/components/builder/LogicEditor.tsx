'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { DraftField } from '@repo/shared';
import { isChoiceType, optionsOf } from '~/lib/builder/questions';
import { BUTTON, BUTTON_QUIET, INPUT, MUTED } from './ui';

type Logic = NonNullable<DraftField['conditions']>;
type Rule = Logic['rules'][number];

const OPERATORS: { value: Rule['operator']; label: string; needsValue: boolean }[] = [
  { value: 'equals',       label: 'is',              needsValue: true },
  { value: 'not_equals',   label: 'is not',          needsValue: true },
  { value: 'contains',     label: 'contains',        needsValue: true },
  { value: 'greater_than', label: 'is greater than', needsValue: true },
  { value: 'less_than',    label: 'is less than',    needsValue: true },
  { value: 'is_empty',     label: 'is empty',        needsValue: false },
  { value: 'is_not_empty', label: 'is answered',     needsValue: false },
];

interface LogicEditorProps {
  field: DraftField;
  fields: DraftField[];
  onChange: (conditions: DraftField['conditions']) => void;
}

/** "Show this question when …" rules, based on the answers to other questions. */
export default function LogicEditor({ field, fields, onChange }: LogicEditorProps) {
  const sources = fields.filter((f) => f.id !== field.id);
  const logic = field.conditions;
  const name = (f: DraftField) => `${fields.indexOf(f) + 1}. ${f.label || 'Untitled question'}`;

  if (sources.length === 0) {
    return <p className={`text-xs leading-5 ${MUTED}`}>Add another question to show or hide this one based on its answer.</p>;
  }
  const blank: Rule = { sourceFieldId: sources[0]!.id, operator: 'equals', value: '' };

  if (!logic) {
    return (
      <button type="button" className={`${BUTTON} w-full`} onClick={() => onChange({ action: 'show', match: 'all', rules: [blank] })}>
        <Plus size={14} aria-hidden="true" /> Add a rule
      </button>
    );
  }

  const setRule = (index: number, patch: Partial<Rule>) =>
    onChange({ ...logic, rules: logic.rules.map((r, i) => (i === index ? { ...r, ...patch } : r)) });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
        <select aria-label="Show or hide" className={`${INPUT} !w-auto`} value={logic.action} onChange={(e) => onChange({ ...logic, action: e.target.value as Logic['action'] })}>
          <option value="show">Show</option>
          <option value="hide">Hide</option>
        </select>
        <span>this when</span>
        <select aria-label="All or any" className={`${INPUT} !w-auto`} value={logic.match} onChange={(e) => onChange({ ...logic, match: e.target.value as Logic['match'] })}>
          <option value="all">all</option>
          <option value="any">any</option>
        </select>
        <span>of these match:</span>
      </div>

      {logic.rules.map((rule, i) => {
        const source = fields.find((f) => f.id === rule.sourceFieldId);
        const choices = source && isChoiceType(source.type) ? optionsOf(source).filter(Boolean) : [];
        const needsValue = OPERATORS.find((o) => o.value === rule.operator)?.needsValue;
        return (
          <fieldset key={i} className="flex flex-col gap-1.5 rounded-md border border-[#34343c] p-2">
            <legend className="sr-only">Rule {i + 1}</legend>
            <select aria-label="Question" className={INPUT} value={rule.sourceFieldId} onChange={(e) => setRule(i, { sourceFieldId: e.target.value, value: '' })}>
              {sources.map((f) => <option key={f.id} value={f.id}>{name(f)}</option>)}
            </select>
            <select aria-label="Comparison" className={INPUT} value={rule.operator} onChange={(e) => setRule(i, { operator: e.target.value as Rule['operator'] })}>
              {OPERATORS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {needsValue && (choices.length > 0 ? (
              <select aria-label="Answer" className={INPUT} value={rule.value} onChange={(e) => setRule(i, { value: e.target.value })}>
                <option value="">Choose an answer</option>
                {choices.map((o, n) => <option key={`${n}-${o}`} value={o}>{o}</option>)}
              </select>
            ) : (
              <input aria-label="Answer" className={INPUT} value={rule.value} placeholder="Answer" onChange={(e) => setRule(i, { value: e.target.value })} />
            ))}
            <button
              type="button"
              className={`${BUTTON_QUIET} self-end`}
              onClick={() => {
                const rules = logic.rules.filter((_, n) => n !== i);
                onChange(rules.length ? { ...logic, rules } : null);
              }}
            >
              <Trash2 size={13} aria-hidden="true" /> Remove rule
            </button>
          </fieldset>
        );
      })}

      {logic.rules.length < 10 && (
        <button type="button" className={BUTTON} onClick={() => onChange({ ...logic, rules: [...logic.rules, blank] })}>
          <Plus size={14} aria-hidden="true" /> Add another rule
        </button>
      )}
    </div>
  );
}
