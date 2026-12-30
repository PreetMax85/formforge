'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { ThankYouStyle } from '@repo/shared';

interface ThankYouScreenProps {
  style: ThankYouStyle;
  title: string;
  message: string;
  resetLabel: string;
  onReset: () => void;
  headingLevel?: 1 | 2;
  /** Animate even when the system asks for reduced motion. */
  ignoreReducedMotion?: boolean;
}

const SCRAMBLE = '<>[]{}=+*/\\#%&0123456789ABCDEF';
const DECODED = 'Response recorded';

/** Scrambled glyphs that settle left to right into a fixed line. */
function Decode({ ignoreReducedMotion }: { ignoreReducedMotion: boolean }) {
  const [shown, setShown] = useState(DECODED);

  useEffect(() => {
    if (!ignoreReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Motion may have been turned off part way through.
      setShown(DECODED);
      return;
    }
    const started = performance.now();
    const timer = window.setInterval(() => {
      const settled = Math.floor(((performance.now() - started - 300) / 1200) * DECODED.length);
      setShown(
        [...DECODED].map((c, i) => (i < settled || c === ' ' ? c : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)])).join(''),
      );
      if (settled >= DECODED.length) window.clearInterval(timer);
    }, 70);
    return () => window.clearInterval(timer);
  }, [ignoreReducedMotion]);

  return (
    <p className="mb-4 text-lg" style={{ color: 'var(--text-accent)', fontFamily: 'var(--form-display)' }}>
      <span className="sr-only">{DECODED}</span>
      <span aria-hidden="true">&gt; {shown}</span>
    </p>
  );
}

/** The picture above the thank-you text, drawn the theme's way. */
export function ThankYouMark({ style, ignoreReducedMotion = false }: { style: ThankYouStyle; ignoreReducedMotion?: boolean }) {
  if (style === 'ink') {
    return (
      <svg aria-hidden="true" viewBox="0 0 96 72" className="mb-6 h-28 w-40" fill="none">
        <path
          className="ff-ink"
          pathLength={1}
          d="M10 40c6 3 13 11 19 20 2 2 4 1 5-1C46 37 62 20 88 8"
          stroke="var(--text-accent)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (style === 'decode') return <Decode ignoreReducedMotion={ignoreReducedMotion} />;
  if (style === 'brush') return null;
  return (
    <div aria-hidden="true" className="ff-mark-circle mb-7" data-style={style}>
      <Check size={28} strokeWidth={2.5} />
    </div>
  );
}

/** The stroke under a brushed-in title. */
export function BrushStroke() {
  return (
    <svg aria-hidden="true" viewBox="0 0 220 16" className="mt-2 h-4 w-56" fill="none">
      <path className="ff-ink" pathLength={1} d="M6 11C52 4 118 3 214 7" stroke="var(--text-accent)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Shown after a submission. Each theme arrives in its own way. */
export function ThankYouScreen({ style, title, message, resetLabel, onReset, headingLevel = 1, ignoreReducedMotion }: ThankYouScreenProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The form has just been replaced: move focus so it is announced.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex min-h-full items-center justify-center overflow-clip px-4 py-10 text-center">
      <div data-keep="column" data-thanks={style} className="ff-column ff-thanks flex w-full max-w-[520px] justify-center">
        <div data-keep="card" className="ff-surface flex w-full flex-col items-center">
          <ThankYouMark style={style} ignoreReducedMotion={ignoreReducedMotion} />
          <Heading ref={headingRef} tabIndex={-1} className="ff-thanks-title">{title}</Heading>
          {style === 'brush' && <BrushStroke />}
          <p className="mt-3 max-w-md text-[15px] leading-7" style={{ color: 'var(--text-secondary)' }}>{message}</p>
          <button type="button" onClick={onReset} className="ff-button-quiet mt-9">
            <RotateCcw size={14} aria-hidden="true" />
            {resetLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
