'use client';

import type { ReactNode } from 'react';
import { Check, Star } from 'lucide-react';
import type { Field } from '~/lib/types/field';

interface FormFieldProps {
  field: Field;
  value: string | string[];
  onChange: (value: string | string[]) => void;
  /** Id of the element holding the question text. */
  labelledBy: string;
  error?: string;
}

interface ChoiceProps {
  type: 'radio' | 'checkbox';
  name: string;
  checked: boolean;
  onChange: () => void;
  describedBy?: string;
  children: ReactNode;
}

/** A native radio or checkbox drawn as a full-width row. */
function Choice({ type, name, checked, onChange, describedBy, children }: ChoiceProps) {
  return (
    <label className="ff-choice">
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" aria-describedby={describedBy} />
      <span aria-hidden="true" className={type === 'radio' ? 'ff-mark rounded-full' : 'ff-mark'}>
        {checked && <Check size={12} strokeWidth={3} />}
      </span>
      <span>{children}</span>
    </label>
  );
}

/** Renders the input for one question, styled entirely by the theme. */
export function FormField({ field, value, onChange, labelledBy, error }: FormFieldProps) {
  const strVal  = Array.isArray(value) ? '' : (value ?? '');
  const arrVal  = Array.isArray(value) ? value : [];
  const options = Array.isArray(field.config.options)
    && field.config.options.every((o): o is string => typeof o === 'string')
    ? field.config.options
    : [];
  const maxSelections = typeof field.config.maxSelections === 'number' ? field.config.maxSelections : Infinity;
  const errorId = `${field.id}-error`;

  const text = {
    className: 'ff-input',
    value: strVal,
    'aria-labelledby': labelledBy,
    'aria-describedby': error ? errorId : undefined,
    'aria-invalid': error ? true : undefined,
    'aria-required': field.required,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };

  function toggle(option: string): void {
    if (arrVal.includes(option)) onChange(arrVal.filter((v) => v !== option));
    else if (arrVal.length < maxSelections) onChange([...arrVal, option]);
  }

  let input: ReactNode;

  switch (field.type) {
    case 'short_text':
      input = <input type="text" placeholder={field.placeholder ?? 'Your answer'} {...text} />;
      break;

    case 'long_text':
      input = <textarea placeholder={field.placeholder ?? 'Your answer'} {...text} className="ff-input min-h-36 resize-y" />;
      break;

    case 'email':
      input = <input type="email" autoComplete="email" placeholder={field.placeholder ?? 'you@example.com'} {...text} />;
      break;

    case 'number':
      input = (
        <input
          type="number"
          inputMode="decimal"
          placeholder={field.placeholder ?? '0'}
          min={typeof field.config.min === 'number' ? field.config.min : undefined}
          max={typeof field.config.max === 'number' ? field.config.max : undefined}
          onWheel={(e) => e.currentTarget.blur()}
          {...text}
        />
      );
      break;

    case 'date':
      input = (
        <input
          type="date"
          min={typeof field.config.minDate === 'string' ? field.config.minDate : undefined}
          max={typeof field.config.maxDate === 'string' ? field.config.maxDate : undefined}
          {...text}
        />
      );
      break;

    case 'dropdown':
      input = (
        <select {...text}>
          <option value="">{field.placeholder ?? 'Select an option'}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
      break;

    case 'checkbox':
      input = (
        <Choice type="checkbox" name={field.id} checked={strVal === 'true'} onChange={() => onChange(strVal === 'true' ? 'false' : 'true')} describedBy={error ? `${labelledBy} ${errorId}` : labelledBy}>
          I agree
        </Choice>
      );
      break;

    case 'single_select':
      input = (
        <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-col gap-2">
          {options.map((o, i) => (
            <Choice key={`${i}-${o}`} type="radio" name={field.id} checked={strVal === o} onChange={() => onChange(o)}>{o}</Choice>
          ))}
        </div>
      );
      break;

    case 'multi_select':
      input = (
        <div role="group" aria-labelledby={labelledBy} className="flex flex-col gap-2">
          {options.map((o, i) => (
            <Choice key={`${i}-${o}`} type="checkbox" name={field.id} checked={arrVal.includes(o)} onChange={() => toggle(o)}>{o}</Choice>
          ))}
        </div>
      );
      break;

    case 'rating': {
      const max = field.config.max === 10 ? 10 : 5;
      const rating = Number(strVal) || 0;
      input = (
        <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-1">
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <label key={n} className="ff-star" data-on={n <= rating}>
              <input type="radio" name={field.id} checked={rating === n} onChange={() => onChange(String(n))} className="sr-only" />
              <span className="sr-only">{n} of {max}</span>
              <Star aria-hidden="true" size={max === 10 ? 26 : 34} fill={n <= rating ? 'currentColor' : 'none'} />
            </label>
          ))}
        </div>
      );
      break;
    }

    default:
      input = <p className="ff-error">Unsupported question type: {field.type}</p>;
  }

  return (
    <div className="w-full">
      {input}
      {error && <p id={errorId} role="alert" className="ff-error">{error}</p>}
    </div>
  );
}
