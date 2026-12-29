'use client';

import { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GitBranch, GripVertical, Plus, Star, Trash2, X } from 'lucide-react';
import { DRAFT_TEXT_LIMITS, type DraftField } from '@repo/shared';
import { isChoiceType, optionsOf, questionKind } from '~/lib/builder/questions';
import AutoText from './AutoText';

interface QuestionBlockProps {
  field: DraftField;
  index: number;
  count: number;
  selected: boolean;
  onSelect: () => void;
  onPatch: (patch: Partial<DraftField>) => void;
  /** Called when the creator leaves an option whose text they changed. */
  onRenamed: (before: string, after: string) => void;
  onMove: (to: number) => void;
  onDelete: () => void;
}

/** The options of a choice question, edited in place. */
function Options({ field, onPatch, onRenamed }: Pick<QuestionBlockProps, 'field' | 'onPatch' | 'onRenamed'>) {
  const options = optionsOf(field);
  const listRef = useRef<HTMLUListElement>(null);
  const [focusAt, setFocusAt] = useState<number | null>(null);
  const textOnFocus = useRef('');

  useEffect(() => {
    if (focusAt === null) return;
    listRef.current?.querySelectorAll('input')[focusAt]?.focus();
    setFocusAt(null);
  }, [focusAt]);

  const setOptions = (next: string[]) => onPatch({ config: { ...field.config, options: next } });

  function add(at: number) {
    setOptions([...options.slice(0, at), '', ...options.slice(at)]);
    setFocusAt(at);
  }

  function remove(at: number) {
    setOptions(options.filter((_, i) => i !== at));
    setFocusAt(Math.max(0, at - 1));
  }

  return (
    <>
      <ul ref={listRef} className="flex flex-col gap-1.5">
        {options.map((option, i) => (
          <li key={i} className="ff-option">
            <span aria-hidden="true" className={field.type === 'multi_select' ? 'ff-mark' : 'ff-mark ff-round'} />
            <input
              value={option}
              aria-label={`Option ${i + 1}`}
              placeholder={`Option ${i + 1}`}
              onChange={(e) => setOptions(options.map((o, n) => (n === i ? e.target.value : o)))}
              // Rules follow once the edit is finished: half-typed text can
              // read the same as another option.
              onFocus={(e) => { textOnFocus.current = e.currentTarget.value; }}
              onBlur={(e) => onRenamed(textOnFocus.current, e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter') { e.preventDefault(); add(i + 1); }
                if (e.key === 'Backspace' && option === '' && options.length > 1) { e.preventDefault(); remove(i); }
              }}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
            />
            {options.length > 1 && (
              <button type="button" onClick={() => remove(i)} aria-label={`Remove option ${i + 1}`} className="ff-icon">
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => add(options.length)} className="ff-link mt-2">
        <Plus size={14} aria-hidden="true" /> Add option
      </button>
    </>
  );
}

/** A still picture of the input a respondent will get. */
function InputPreview({ field }: { field: DraftField }) {
  if (field.type === 'rating') {
    const max = field.config.max === 10 ? 10 : 5;
    return (
      <div aria-hidden="true" className="flex flex-wrap gap-2" style={{ color: 'var(--border)' }}>
        {Array.from({ length: max }, (_, i) => <Star key={i} size={max === 10 ? 22 : 30} />)}
      </div>
    );
  }
  if (field.type === 'checkbox') {
    return (
      <div aria-hidden="true" className="ff-option py-2"><span className="ff-mark" />I agree</div>
    );
  }
  const placeholder = field.placeholder
    ?? (field.type === 'email' ? 'you@example.com' : field.type === 'number' ? '0' : field.type === 'date' ? 'Pick a date' : 'Your answer');
  return (
    <div aria-hidden="true" className={`ff-option py-2.5 ${field.type === 'long_text' ? 'min-h-24 items-start' : ''}`} style={{ color: 'var(--placeholder)' }}>
      {placeholder}
    </div>
  );
}

/** One question on the canvas: its text and options are edited where they appear. */
export default function QuestionBlock(props: QuestionBlockProps) {
  const { field, index, count, selected, onSelect, onPatch, onMove, onDelete } = props;
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: field.id });
  const kind = questionKind(field.type);
  const number = index + 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      data-question={field.id}
      data-keep="card"
      data-selected={selected}
      className="ff-block group relative"
      onClick={onSelect}
      // Tabbing into any of its inputs selects the block too.
      onFocus={onSelect}
    >
      <div className="mb-3 flex items-center gap-2">
        <span
          ref={setActivatorNodeRef}
          {...listeners}
          aria-hidden="true"
          className="ff-muted -ml-1.5 cursor-grab touch-none active:cursor-grabbing"
          title="Drag to reorder"
        >
          <GripVertical size={16} />
        </span>
        <button type="button" data-question-button aria-pressed={selected} className="ff-muted flex items-center gap-1.5 rounded text-xs font-medium">
          <kind.icon size={13} aria-hidden="true" />
          Question {number}: {kind.label}
        </button>
        {field.required && <span className="text-xs" style={{ color: 'var(--danger)' }}>Required</span>}
        {field.conditions && (
          <span className="ff-muted flex items-center gap-1 text-xs"><GitBranch size={12} aria-hidden="true" /> Has logic</span>
        )}
        <span className="ff-tools ml-auto flex">
          <button type="button" className="ff-icon" aria-label={`Move question ${number} up`} disabled={index === 0} onClick={() => onMove(index - 1)}>
            <ArrowUp size={14} aria-hidden="true" />
          </button>
          <button type="button" className="ff-icon" aria-label={`Move question ${number} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}>
            <ArrowDown size={14} aria-hidden="true" />
          </button>
          <button type="button" className="ff-icon" aria-label={`Delete question ${number}`} onClick={(e) => { e.stopPropagation(); onDelete(); }}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </span>
      </div>

      <AutoText
        data-label-input
        value={field.label}
        onChange={(label) => onPatch({ label })}
        maxLength={DRAFT_TEXT_LIMITS.label}
        aria-label={`Question ${number} text`}
        placeholder="Type your question"
        className="ff-question"
      />
      {/* Always takes its row: appearing on focus moved the buttons below
          out from under the click that caused it. */}
      <AutoText
        value={field.description ?? ''}
        onChange={(description) => onPatch({ description: description || null })}
        maxLength={DRAFT_TEXT_LIMITS.fieldDescription}
        aria-label={`Question ${number} description`}
        placeholder="Add a description (optional)"
        className={`ff-muted mt-1 text-sm ${selected || field.description ? '' : 'invisible'}`}
      />

      <div className="mt-4">
        {isChoiceType(field.type) ? <Options {...props} /> : <InputPreview field={field} />}
        {field.type === 'dropdown' && <p className="ff-muted mt-2 text-xs">Respondents see these in a dropdown.</p>}
      </div>
    </li>
  );
}
