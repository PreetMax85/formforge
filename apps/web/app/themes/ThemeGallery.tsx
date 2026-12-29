'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { THEME_KEYS, THEME_REGISTRY, resolveAccent, type ThemeKey } from '@repo/shared';
import ThemedForm from '~/components/theme/ThemedForm';
import type { Field } from '~/lib/types/field';

function question(id: string, order: number, patch: Pick<Field, 'type' | 'label' | 'config'>): Field {
  return { id, formId: 'sample', placeholder: null, description: null, required: true, order, conditions: null, createdAt: '', updatedAt: '', ...patch };
}

const QUESTIONS: Field[] = [
  question('sample-pick', 0, { type: 'single_select', label: 'What should we bring back next year?', config: { options: ['The long table dinner', 'Morning walks', 'Lightning talks'] } }),
  question('sample-rate', 1, { type: 'rating', label: 'How was your weekend?', config: { max: 5 } }),
];

/** Theme, accent and effect switches above a sample form that never submits. */
export default function ThemeGallery() {
  const [theme, setTheme] = useState<ThemeKey>('blossom');
  const [accent, setAccent] = useState<string>();
  const [effect, setEffect] = useState(true);
  const { accents, hasEffect } = THEME_REGISTRY[theme];
  const chosen = resolveAccent(theme, accent);

  return (
    <div className="flex h-dvh flex-col bg-[#101013] text-[#ededf0]">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#26262c] px-4 py-3">
        <Link href="/" className="flex items-center gap-1.5 text-sm text-[#a9a9b4] hover:text-white">
          <ArrowLeft size={14} aria-hidden="true" />
          FormForge
        </Link>
        <div role="group" aria-label="Theme" className="order-last flex w-full gap-1 overflow-x-auto lg:order-none lg:w-auto">
          {THEME_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === theme}
              onClick={() => setTheme(key)}
              className="shrink-0 rounded-md px-3 py-1.5 text-sm text-[#a9a9b4] hover:text-white aria-pressed:bg-[#2a2a31] aria-pressed:text-white"
            >
              {THEME_REGISTRY[key].label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-4">
          <div role="group" aria-label="Accent" className="flex gap-1.5">
            {accents.map((color, i) => (
              <button
                key={color}
                type="button"
                aria-label={`Accent ${i + 1} of ${accents.length}`}
                aria-pressed={color === chosen}
                onClick={() => setAccent(color)}
                className="h-6 w-6 rounded-full border-2 border-transparent aria-pressed:border-white"
                style={{ background: color, boxShadow: 'inset 0 0 0 2px #101013' }}
              />
            ))}
          </div>
          {hasEffect && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#a9a9b4]">
              <input type="checkbox" checked={effect} onChange={(e) => setEffect(e.target.checked)} />
              Effect
            </label>
          )}
        </div>
      </header>
      <main className="min-h-0 flex-1">
        <ThemedForm
          // A new theme starts the sample again, so its finale can be replayed.
          key={theme}
          mode="preview"
          formConfig={{
            id: 'sample', slug: 'theme-sample', title: 'Weekend retreat feedback',
            description: 'Two quick questions. Nothing you answer here is saved or sent.',
            theme, themeSettings: { accent, effect }, showProgressBar: true, requireEmail: false, allowAnonymous: true,
            thankYouTitle: 'Thank you!', thankYouMessage: 'Your answers would reach the organiser now.', fields: QUESTIONS,
          }}
        />
      </main>
    </div>
  );
}
