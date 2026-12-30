'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { THEME_REGISTRY, type ThemeKey } from '@repo/shared';

interface ThemeCard {
  theme:       ThemeKey;
  title:       string;
  description: string;
}

const THEMES: readonly ThemeCard[] = [
  {
    theme:       'blossom',
    title:       'Petals, then a gust',
    description: 'A few petals drift past at first. More fall with every answer, and submitting sends a gust across the page.',
  },
  {
    theme:       'stage',
    title:       'Lights up, confetti down',
    description: 'Spotlights brighten as the form fills in, then swing onto the Submit button and set off gold confetti.',
  },
  {
    theme:       'aura',
    title:       'A charge that builds',
    description: 'Violet orbs gather strength behind the questions, and a ring of energy opens from the button at the end.',
  },
];

/** Colours come from the theme itself, so a card always matches its form. */
const CARDS = THEMES.map((card) => {
  const { label, tokens, accents } = THEME_REGISTRY[card.theme];
  return { ...card, label, accents, accent: accents[0], bg: tokens.bgPrimary, textColor: tokens.textPrimary };
});

export default function ThemesSection() {
  return (
    <section
      style={{
        background: '#0e0e0e',
        padding:    '96px 24px',
      }}
    >
      <div style={{ maxWidth: '1152px', margin: '0 auto' }}>
        <p
          style={{
            fontFamily:    "var(--font-mono), monospace",
            fontSize:      '11px',
            color:         '#569cd6',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            marginBottom:  '16px',
          }}
        >
          {'// Themes'}
        </p>

        <h2
          style={{
            fontFamily: "var(--font-display), sans-serif",
            fontSize:   'clamp(28px, 4vw, 44px)',
            fontWeight: 700,
            color:      '#d4d4d4',
            lineHeight: 1.15,
            marginBottom: '56px',
            letterSpacing: '-0.01em',
            maxWidth:   '640px',
          }}
        >
          Same form. Different worlds.
          <br />
          <em style={{ fontStyle: 'italic', color: '#9ca3af' }}>Zero login required.</em>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3" style={{ gap: '16px' }}>
          {CARDS.map((t) => (
            <Link
              key={t.theme}
              href={`/themes?theme=${t.theme}`}
              style={{
                textDecoration: 'none',
                display:        'block',
                background:     t.bg,
                border:         `1px solid ${t.accent}30`,
                padding:        '28px 24px',
                transition:     'border-color 0.18s, transform 0.18s, box-shadow 0.18s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = `${t.accent}80`;
                e.currentTarget.style.transform   = 'translateY(-3px)';
                e.currentTarget.style.boxShadow   = `0 10px 30px ${t.accent}20`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = `${t.accent}30`;
                e.currentTarget.style.transform   = 'translateY(0)';
                e.currentTarget.style.boxShadow   = 'none';
              }}
            >
              {/* Badge */}
              <span
                style={{
                  fontFamily:    "var(--font-mono), monospace",
                  fontSize:      '10px',
                  color:         t.accent,
                  background:    `${t.accent}18`,
                  border:        `1px solid ${t.accent}40`,
                  padding:       '2px 8px',
                  letterSpacing: '0.06em',
                  display:       'inline-block',
                  marginBottom:  '20px',
                }}
              >
                {t.label}
              </span>

              {/* Title */}
              <h3
                style={{
                  fontFamily:   "var(--font-display), sans-serif",
                  fontSize:     '22px',
                  fontWeight:   700,
                  color:        t.textColor,
                  marginBottom: '10px',
                  lineHeight:   1.2,
                }}
              >
                {t.title}
              </h3>

              {/* Description */}
              <p
                style={{
                  fontFamily:   "var(--font-sans), sans-serif",
                  fontSize:     '13px',
                  color:        t.textColor,
                  opacity:      0.7,
                  lineHeight:   1.55,
                  marginBottom: '20px',
                  minHeight:    '60px',
                }}
              >
                {t.description}
              </p>

              {/* Accents a creator can choose from */}
              <div className="flex items-center justify-between" style={{ marginBottom: '20px' }}>
                <div className="flex gap-1">
                  {t.accents.map((accent) => (
                    <span
                      key={accent}
                      style={{
                        display:     'inline-block',
                        width:       '14px',
                        height:      '14px',
                        background:  accent,
                        border:      '1px solid rgba(255,255,255,0.15)',
                      }}
                    />
                  ))}
                </div>
                <span
                  style={{
                    fontFamily:    'var(--font-mono), monospace',
                    fontSize:      '10px',
                    color:         t.textColor,
                    opacity:       0.7,
                    letterSpacing: '0.06em',
                  }}
                >
                  {t.accents.length} accent colours
                </span>
              </div>

              {/* CTA */}
              <div
                className="flex items-center gap-1"
                style={{
                  fontFamily:    "var(--font-mono), monospace",
                  fontSize:      '12px',
                  color:         t.accent,
                  letterSpacing: '0.06em',
                  paddingTop:    '14px',
                  borderTop:     `1px solid ${t.accent}20`,
                }}
              >
                Try this theme
                <ChevronRight size={12} />
              </div>
            </Link>
          ))}
        </div>

        <p
          style={{
            textAlign:  'center',
            fontFamily: "var(--font-mono), monospace",
            fontSize:   '11px',
            color:      '#8b929e',
            marginTop:  '40px',
            maxWidth:   '500px',
            margin:     '40px auto 0',
            lineHeight: 1.6,
          }}
        >
          The effect builds with each answer and finishes on Submit.
          It stays still for anyone who has asked for less motion.{' '}
          <Link href="/themes" className="text-[#d4d4d4] underline underline-offset-4">See every theme</Link>
        </p>
      </div>
    </section>
  );
}
