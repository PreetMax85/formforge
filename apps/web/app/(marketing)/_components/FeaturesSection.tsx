'use client';

import {
  PenLine, GitBranch, BarChart2, Globe, Palette, ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

interface Feature {
  icon:        LucideIcon;
  color:       string;
  title:       string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon:        PenLine,
    color:       '#569cd6',
    title:       'You Write on the Form Itself',
    description: 'The builder is your form, already in its theme. Click a title, a question or an option and type. Settings for whatever you select sit beside it.',
  },
  {
    icon:        GitBranch,
    color:       '#4ec9b0',
    title:       'Conditional Logic That Works',
    description: 'Show or hide questions based on earlier answers. Rules can chain: if A then B, if B then C.',
  },
  {
    icon:        BarChart2,
    color:       '#dcdcaa',
    title:       'See Where People Give Up',
    description: 'How many people reached each question, how many left there and how long they spent on it. With too few visits to judge, it says so.',
  },
  {
    icon:        Globe,
    color:       '#4ec9b0',
    title:       'Public and Unlisted',
    description: 'Public forms appear on the Explore page. Unlisted forms are direct-link only. Both work without login for respondents.',
  },
  {
    icon:        Palette,
    color:       '#c586c0',
    title:       'Themes That Mean Something',
    description: 'Falling petals, stage lights, code rain, a rising sun. People get a full screen that reacts to them, not a white box.',
  },
  {
    icon:        ShieldCheck,
    color:       '#ce9178',
    title:       'Spam Protection Baked In',
    description: 'A hidden field catches simple bots, double submissions are stopped and floods from one network are filtered out.',
  },
];

export default function FeaturesSection() {
  return (
    <section
      style={{
        background: '#0a0a0a',
        padding:    '96px 24px',
        borderTop:  '1px solid #1a1a1a',
        borderBottom: '1px solid #1a1a1a',
      }}
    >
      <div style={{ maxWidth: '1152px', margin: '0 auto' }}>
        {/* Section label */}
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
          {'// What you get'}
        </p>

        {/* Headline */}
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
          Everything a form builder
          <br />
          <em style={{ fontStyle: 'italic', color: '#9ca3af' }}>should have. Finally.</em>
        </h2>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style={{ gap: '16px' }}>
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                style={{
                  background:  '#141414',
                  border:      '1px solid #2a2a2a',
                  padding:     '24px',
                  transition:  'border-color 0.15s, transform 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(86,156,214,0.4)';
                  e.currentTarget.style.transform   = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#2a2a2a';
                  e.currentTarget.style.transform   = 'translateY(0)';
                }}
              >
                <div
                  className="flex items-center justify-center"
                  style={{
                    width:       '32px',
                    height:      '32px',
                    background:  `${f.color}14`,
                    border:      `1px solid ${f.color}30`,
                    marginBottom:'18px',
                  }}
                >
                  <Icon size={16} style={{ color: f.color }} />
                </div>
                <h3
                  style={{
                    fontFamily:   "var(--font-display), sans-serif",
                    fontSize:     '17px',
                    fontWeight:   600,
                    color:        '#d4d4d4',
                    marginBottom: '10px',
                    lineHeight:   1.3,
                  }}
                >
                  {f.title}
                </h3>
                <p
                  style={{
                    fontFamily: "var(--font-sans), sans-serif",
                    fontSize:   '13px',
                    color:      '#9ca3af',
                    lineHeight: 1.6,
                  }}
                >
                  {f.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
