'use client';

import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check, Play, Trash2 } from 'lucide-react';
import {
  DRAFT_TEXT_LIMITS, THEME_KEYS, THEME_REGISTRY, resolveAccent,
  type DraftContent, type DraftField, type ThemeKey, type ThemeSettings,
} from '@repo/shared';
import { questionKind } from '~/lib/builder/questions';
import LogicEditor from './LogicEditor';
import { BUTTON, INPUT, MUTED } from './ui';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-[#26262c] px-4 py-4 last:border-b-0">
      <h3 className="mb-2.5 text-xs font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="group flex w-full items-center justify-between gap-3 py-1 text-[13px]">
      {label}
      <span aria-hidden="true" className="flex h-5 w-9 items-center rounded-full bg-[#4a4a55] p-0.5 transition-colors group-aria-checked:bg-[#8b8cf8]">
        <span className="h-4 w-4 rounded-full bg-white transition-transform group-aria-checked:translate-x-4" />
      </span>
    </button>
  );
}

interface ThemePanelProps {
  content: DraftContent;
  onTheme: (theme: ThemeKey) => void;
  onSettings: (settings: ThemeSettings) => void;
  onPlayFinale: () => void;
}

/** Shown when no question is selected: how the form looks. */
export function ThemePanel({ content, onTheme, onSettings, onPlayFinale }: ThemePanelProps) {
  const { theme, themeSettings } = content;
  const { accents, hasEffect } = THEME_REGISTRY[theme];
  const accent = resolveAccent(theme, themeSettings.accent);

  return (
    <>
      <Section title="Theme">
        <div className="grid grid-cols-2 gap-2">
          {THEME_KEYS.map((key) => {
            const { label, tokens, accents: [swatch] } = THEME_REGISTRY[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={key === theme}
                // A new theme brings its own accents.
                onClick={() => onTheme(key)}
                className="rounded-lg border border-[#34343c] p-1 text-left aria-pressed:border-[#9b9cff] aria-pressed:ring-1 aria-pressed:ring-[#9b9cff]"
              >
                <span className="block rounded-md px-2 py-2.5" style={{ background: tokens.bgPrimary, boxShadow: `inset 0 0 0 1px ${tokens.borderSubtle}` }}>
                  <span aria-hidden="true" className="mb-1.5 block h-1 w-10 rounded-full" style={{ background: tokens.textPrimary }} />
                  <span aria-hidden="true" className="block h-2.5 w-6 rounded-sm" style={{ background: swatch }} />
                </span>
                <span className="block px-1 pt-1 text-xs">{label}</span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Accent">
        <div role="group" aria-label="Accent colour" className="flex gap-2">
          {accents.map((color, i) => (
            <button
              key={color}
              type="button"
              aria-label={`Accent ${i + 1} of ${accents.length}`}
              aria-pressed={color === accent}
              onClick={() => onSettings({ ...themeSettings, accent: color })}
              className="flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-inset ring-white/25"
              style={{ background: color }}
            >
              {color === accent && <Check size={14} strokeWidth={3} aria-hidden="true" className="rounded-full bg-black/60 p-0.5 text-white" />}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Motion">
        {hasEffect && (
          <Switch label="Background effect" checked={themeSettings.effect} onChange={(effect) => onSettings({ ...themeSettings, effect })} />
        )}
        <button type="button" className={`${BUTTON} mt-2 w-full`} onClick={onPlayFinale}>
          <Play size={13} aria-hidden="true" /> Play finale
        </button>
        <p className={`mt-2 text-xs leading-5 ${MUTED}`}>What respondents see when they submit. Reduced-motion settings turn animation off.</p>
      </Section>
      <Section title="Keyboard">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
          {[['/', 'Add a question'], ['↑ ↓', 'Select a question'], ['Alt ↑ ↓', 'Move it'], ['Delete', 'Remove it'], ['Esc', 'Deselect']].map(([key, what]) => (
            <div key={key} className="contents">
              <dt><kbd className="rounded border border-[#4a4a55] px-1.5 py-0.5 font-mono text-[11px]">{key}</kbd></dt>
              <dd className={MUTED}>{what}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}

/** A number box that keeps what is typed: rewriting "1.0" as "1" mid-typing turned 1.05 into 15. */
function NumberInput({ value, onChange }: { value: number | undefined; onChange: (value: number | undefined) => void }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  // Follow changes made elsewhere (undo, reload, another question).
  const parsed = text === '' ? undefined : Number(text);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value !== parsed) setText(value === undefined ? '' : String(value));
  }
  return (
    <input
      type="number"
      className={`${INPUT} mt-1`}
      value={text}
      placeholder="Any"
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value === '' ? undefined : Number(e.target.value));
      }}
    />
  );
}

const TEXT_INPUT_TYPES = new Set<DraftField['type']>(['short_text', 'long_text', 'email', 'number', 'dropdown']);

interface QuestionPanelProps {
  field: DraftField;
  fields: DraftField[];
  onPatch: (patch: Partial<DraftField>) => void;
  onMove: (to: number) => void;
  onDelete: () => void;
}

/** Settings, logic, order and removal for the selected question. */
export function QuestionPanel({ field, fields, onPatch, onMove, onDelete }: QuestionPanelProps) {
  const index = fields.findIndex((f) => f.id === field.id);
  const kind = questionKind(field.type);
  const setConfig = (patch: Record<string, unknown>) => onPatch({ config: { ...field.config, ...patch } });
  const numberValue = (key: string) => (typeof field.config[key] === 'number' ? field.config[key] : undefined);

  return (
    <>
      <Section title={`Question ${index + 1}: ${kind.label}`}>
        <Switch label="Required" checked={field.required} onChange={(required) => onPatch({ required })} />
        {TEXT_INPUT_TYPES.has(field.type) && (
          <label className="mt-3 block text-[13px]">
            Placeholder
            <input
              className={`${INPUT} mt-1`}
              value={field.placeholder ?? ''}
              maxLength={DRAFT_TEXT_LIMITS.placeholder}
              onChange={(e) => onPatch({ placeholder: e.target.value || null })}
            />
          </label>
        )}
        {field.type === 'rating' && (
          <div role="group" aria-label="Number of stars" className="mt-3 flex items-center gap-2 text-[13px]">
            Stars
            {[5, 10].map((max) => (
              <button key={max} type="button" aria-pressed={(field.config.max === 10 ? 10 : 5) === max} onClick={() => setConfig({ max })} className={`${BUTTON} aria-pressed:border-[#9b9cff] aria-pressed:bg-[#2a2a44]`}>
                {max}
              </button>
            ))}
          </div>
        )}
        {field.type === 'number' && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(['min', 'max'] as const).map((key) => (
              <label key={key} className="text-[13px]">
                {key === 'min' ? 'Smallest' : 'Largest'}
                <NumberInput key={`${field.id}-${key}`} value={numberValue(key)} onChange={(n) => setConfig({ [key]: n })} />
              </label>
            ))}
          </div>
        )}
      </Section>
      <Section title="Logic">
        <LogicEditor field={field} fields={fields} onChange={(conditions) => onPatch({ conditions })} />
      </Section>
      <Section title="Order">
        <div className="flex gap-2">
          <button type="button" className={`${BUTTON} flex-1`} disabled={index === 0} onClick={() => onMove(index - 1)}>
            <ArrowUp size={14} aria-hidden="true" /> Move up
          </button>
          <button type="button" className={`${BUTTON} flex-1`} disabled={index === fields.length - 1} onClick={() => onMove(index + 1)}>
            <ArrowDown size={14} aria-hidden="true" /> Move down
          </button>
        </div>
        <button type="button" className={`${BUTTON} mt-2 w-full !text-[#ff9b9b]`} onClick={onDelete}>
          <Trash2 size={14} aria-hidden="true" /> Delete question
        </button>
        <p className={`mt-2 text-xs leading-5 ${MUTED}`}>A published question leaves the live form when you publish. Its answers are kept.</p>
      </Section>
    </>
  );
}
