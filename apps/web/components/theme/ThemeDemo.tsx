'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { THEME_KEYS, THEME_REGISTRY, resolveAccent, type ThemeKey } from '@repo/shared';
import ThemedForm from './ThemedForm';
import type { Field } from '~/lib/types/field';

function question(id: string, order: number, patch: Pick<Field, 'type' | 'label' | 'config'>): Field {
  return { id, formId: 'sample', placeholder: null, description: null, required: true, order, conditions: null, createdAt: '', updatedAt: '', ...patch };
}

const QUESTIONS: Field[] = [
  question('sample-pick', 0, { type: 'single_select', label: 'What should we bring back next year?', config: { options: ['The long table dinner', 'Morning walks', 'Lightning talks'] } }),
  question('sample-rate', 1, { type: 'rating', label: 'How was your weekend?', config: { max: 5 } }),
];

interface ThemeDemoProps {
  /** Sizes the box; the form fills what the switches leave. */
  className: string;
  /** Extra content at the start of the switch bar. */
  lead?: ReactNode;
  /** Set when the demo is one part of a page, which then owns the top heading. */
  embedded?: boolean;
  initialTheme?: ThemeKey;
}

/** Theme, accent and effect switches above a real two-question form that sends nothing. */
export default function ThemeDemo({ className, lead, embedded = false, initialTheme = 'blossom' }: ThemeDemoProps) {
  const [theme, setTheme] = useState<ThemeKey>(initialTheme);
  const [accent, setAccent] = useState<string>();
  const [effect, setEffect] = useState(true);
  // Only this demo offers a way past the system's reduced-motion setting, and only until it unmounts.
  const [playAnyway, setPlayAnyway] = useState(false);
  // Bumped to start the sample over, so a new theme's finale can be watched.
  const [run, setRun] = useState(0);
  const finished = useRef(false);
  const { accents, hasEffect } = THEME_REGISTRY[theme];
  const chosen = resolveAccent(theme, accent);

  return (
    // Blocked from session replay: nothing done in the sample is recorded anywhere.
    <div data-sentry-block className={`flex flex-col bg-[#141417] text-[#ededf0] ${className}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#2a2a31] px-3 py-2.5">
        {lead}
        {/* One scrolling row on phones, so the form starts higher. */}
        <div role="group" aria-label="Theme" className="flex w-full min-w-0 gap-1 overflow-x-auto max-sm:pr-8 max-sm:[mask-image:linear-gradient(to_right,black_85%,transparent)] sm:w-auto sm:flex-wrap">
          {THEME_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === theme}
              onClick={() => {
                setTheme(key);
                if (finished.current) setRun((n) => n + 1);
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] text-[#b4b4bf] hover:text-white aria-pressed:bg-[#2c2c34] aria-pressed:text-white"
            >
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full ring-1 ring-inset ring-white/30" style={{ background: THEME_REGISTRY[key].accents[0] }} />
              {THEME_REGISTRY[key].label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-4">
          <div role="group" aria-label="Accent colour" className="flex gap-1.5">
            {accents.map((color, i) => (
              <button
                key={color}
                type="button"
                aria-label={`Accent ${i + 1} of ${accents.length}`}
                aria-pressed={color === chosen}
                onClick={() => setAccent(color)}
                className="h-6 w-6 rounded-full border-2 border-transparent aria-pressed:border-white"
                style={{ background: color, boxShadow: 'inset 0 0 0 2px #141417' }}
              />
            ))}
          </div>
          {hasEffect && (
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#b4b4bf]">
              <input type="checkbox" checked={effect} onChange={(e) => setEffect(e.target.checked)} />
              Effect
            </label>
          )}
        </div>
        {/* Shown by CSS alone, so the server's HTML is right for everyone. */}
        <div className="hidden w-full flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-[#b4b4bf] motion-reduce:flex">
          <button
            type="button"
            aria-pressed={playAnyway}
            onClick={() => {
              setPlayAnyway(!playAnyway);
              if (playAnyway) return;
              setEffect(true);
              if (finished.current) setRun((n) => n + 1);
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[#ededf0] ring-1 ring-inset ring-[#74747f] hover:text-white aria-pressed:bg-[#ededf0] aria-pressed:text-[#141417] aria-pressed:ring-[#ededf0]"
          >
            <Play size={13} aria-hidden="true" />
            Play effects anyway
          </button>
          {playAnyway ? 'Playing until you leave this page.' : 'Your device asks for less motion, so effects stay still.'}
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <ThemedForm
          key={run}
          mode="preview"
          embedded={embedded}
          ignoreReducedMotion={playAnyway}
          // Only a submitted sample restarts on a theme change; answers in progress stay.
          onSubmitted={() => { finished.current = true; }}
          onProgress={(progress) => { if (progress < 1) finished.current = false; }}
          formConfig={{
            id: 'sample', slug: 'theme-sample', title: 'Weekend retreat feedback',
            description: 'Two quick questions. Nothing you answer here is saved or sent.',
            theme, themeSettings: { accent, effect }, showProgressBar: true, requireEmail: false, allowAnonymous: true,
            thankYouTitle: 'Thank you!', thankYouMessage: 'On your own form, this answer would now be on your dashboard.', fields: QUESTIONS,
          }}
        />
      </div>
    </div>
  );
}
