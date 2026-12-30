'use client';

import Link from 'next/link';
import { FIELD_TYPES, THEME_KEYS } from '@repo/shared';
import ThemeDemo from '~/components/theme/ThemeDemo';

const HERO_STATS = [
  { value: String(FIELD_TYPES.length), label: 'question types'     },
  { value: String(THEME_KEYS.length),  label: 'themes'             },
  { value: '0',                        label: 'sign-ins to answer' },
] as const;

/** The switches show every theme but Neon. */
const SHOWCASE_THEMES = THEME_KEYS.filter((key) => key !== 'neon');

export default function HeroSection() {
  return (
    <section
      style={{
        background: '#0e0e0e',
        padding:    '96px 24px 64px',
        position:   'relative',
        overflow:   'hidden',
      }}
    >
      {/* Ambient glow behind the form */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          top:      '20%',
          right:    '-8%',
          width:    '480px',
          height:   '480px',
          background: 'radial-gradient(circle, rgba(86,156,214,0.12) 0%, transparent 60%)',
          pointerEvents: 'none',
        }}
      />

      <div
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] gap-12"
        style={{ maxWidth: '1152px', margin: '0 auto', alignItems: 'center', position: 'relative' }}
      >
        {/* ── Copy column ─────────────────────────────────────── */}
        <div>
          <p
            style={{
              fontFamily:    "var(--font-mono), monospace",
              fontSize:      '11px',
              color:         '#569cd6',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              marginBottom:  '20px',
            }}
          >
            {'// Forms people enjoy finishing'}
          </p>

          <h1
            style={{
              fontFamily: "var(--font-display), sans-serif",
              fontSize:   'clamp(40px, 4.4vw, 56px)',
              fontWeight: 700,
              color:      '#d4d4d4',
              lineHeight: 1.05,
              marginBottom: '20px',
              letterSpacing: '-0.02em',
            }}
          >
            Forms deserve
            <br />
            better tooling.
            <span
              aria-hidden
              className="cursor-blink"
              style={{
                display:        'inline-block',
                width:          '4px',
                height:         '0.85em',
                background:     '#569cd6',
                marginLeft:     '6px',
                verticalAlign:  '-12%',
              }}
            />
          </h1>

          <p
            style={{
              fontFamily: "var(--font-sans), sans-serif",
              fontSize:   '17px',
              color:      '#9ca3af',
              lineHeight: 1.6,
              maxWidth:   '480px',
              marginBottom: '36px',
            }}
          >
            One question at a time, in a theme that builds as people answer.
            This one works: pick a theme, answer it and press Submit. Nothing is sent.
          </p>

          {/* Stats row */}
          <div
            className="flex items-center gap-6"
            style={{ marginBottom: '36px' }}
          >
            {HERO_STATS.map((s, i) => (
              <div key={s.label} className="flex items-center gap-6">
                <div>
                  <p
                    style={{
                      fontFamily: "var(--font-mono), monospace",
                      fontSize:   '22px',
                      fontWeight: 600,
                      color:      '#d4d4d4',
                      lineHeight: 1,
                    }}
                  >
                    {s.value}
                  </p>
                  <p
                    style={{
                      fontFamily: "var(--font-sans), sans-serif",
                      fontSize:   '11px',
                      color:      '#8b929e',
                      marginTop:  '4px',
                    }}
                  >
                    {s.label}
                  </p>
                </div>
                {i < HERO_STATS.length - 1 && (
                  <div style={{ width: '1px', height: '32px', background: '#2a2a2a' }} />
                )}
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              style={{
                fontFamily:     "var(--font-sans), sans-serif",
                fontSize:       '14px',
                fontWeight:     600,
                background:     '#569cd6',
                color:           '#0e0e0e',
                padding:        '12px 22px',
                textDecoration:  'none',
                border:          '1px solid #569cd6',
                letterSpacing:  '0.01em',
                transition:     'opacity 0.15s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.88')}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
            >
              Start Building — it&apos;s free
            </Link>

            <Link
              href="/themes"
              style={{
                fontFamily:    "var(--font-sans), sans-serif",
                fontSize:      '14px',
                background:    'transparent',
                color:         '#9ca3af',
                padding:       '12px 22px',
                textDecoration:'none',
                border:        '1px solid #3c3c3c',
                transition:    'border-color 0.15s, color 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#5c5c5c';
                e.currentTarget.style.color = '#d4d4d4';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#3c3c3c';
                e.currentTarget.style.color = '#9ca3af';
              }}
            >
              Try it full screen
            </Link>
          </div>
        </div>

        {/* ── Live form column ────────────────────────────────── */}
        <ThemeDemo
          embedded
          themes={SHOWCASE_THEMES}
          className="h-[700px] overflow-hidden border border-[#3c3c3c] shadow-[0_10px_60px_rgba(86,156,214,0.15),0_4px_20px_rgba(0,0,0,0.6)]"
        />
      </div>
    </section>
  );
}
