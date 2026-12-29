export const THEME_KEYS = [
  'minimal', 'paper', 'blossom', 'stage', 'aura', 'terminal', 'retro', 'neon',
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];

export const DEFAULT_THEME: ThemeKey = 'minimal';

/** How the thank-you screen arrives. */
export type ThankYouStyle =
  'check' | 'ink' | 'brush' | 'spotlight' | 'ring' | 'decode' | 'sunrise' | 'glitch';

export interface ThemeTokens {
  bgPrimary:     string;
  bgSecondary:   string;
  bgTertiary:    string;
  border:        string;
  borderSubtle:  string;
  textPrimary:   string;
  textSecondary: string;
  placeholder:   string;
  danger:        string;
}

export interface ThemeDefinition {
  label:         string;
  scheme:        'light' | 'dark';
  tokens:        ThemeTokens;
  /** Accents a creator may choose from. The first is the default. */
  accents:       readonly [string, string, string, ...string[]];
  thankYouStyle: ThankYouStyle;
  /** Whether the theme has an ambient effect behind the form. */
  hasEffect:     boolean;
  font:          'sans' | 'serif' | 'mono';
  /** Corner radius of inputs, buttons and cards, in pixels. */
  radius:        number;
}

export const THEME_REGISTRY: Record<ThemeKey, ThemeDefinition> = {
  minimal: {
    label: 'Minimal', scheme: 'light', font: 'sans', radius: 10, hasEffect: false, thankYouStyle: 'check',
    tokens: {
      bgPrimary: '#ffffff', bgSecondary: '#f7f7f8', bgTertiary: '#eeeef1',
      border: '#85858f', borderSubtle: '#e6e6ea',
      textPrimary: '#18181b', textSecondary: '#52525b', placeholder: '#6b6b74', danger: '#b91c1c',
    },
    accents: ['#4f46e5', '#0f766e', '#be185d', '#18181b'],
  },
  paper: {
    label: 'Paper', scheme: 'light', font: 'serif', radius: 4, hasEffect: false, thankYouStyle: 'ink',
    tokens: {
      bgPrimary: '#f6f1e6', bgSecondary: '#fcf9f2', bgTertiary: '#ede6d6',
      border: '#877d6b', borderSubtle: '#e2d9c6',
      textPrimary: '#29241c', textSecondary: '#584f40', placeholder: '#6d6454', danger: '#a32020',
    },
    accents: ['#2c4a8a', '#8c3a22', '#2e6448'],
  },
  blossom: {
    label: 'Blossom', scheme: 'dark', font: 'sans', radius: 12, hasEffect: true, thankYouStyle: 'brush',
    tokens: {
      bgPrimary: '#17181b', bgSecondary: '#222328', bgTertiary: '#2b2c32',
      border: '#6e6b74', borderSubtle: '#2b2c32',
      textPrimary: '#f1ebe6', textSecondary: '#bdb3aa', placeholder: '#9d958e', danger: '#ff8a80',
    },
    accents: ['#ec9fb5', '#f2b49b', '#c4b2f0'],
  },
  stage: {
    label: 'Stage', scheme: 'dark', font: 'sans', radius: 8, hasEffect: true, thankYouStyle: 'spotlight',
    tokens: {
      bgPrimary: '#0b0a08', bgSecondary: '#17140f', bgTertiary: '#211d15',
      border: '#6f6142', borderSubtle: '#211d15',
      textPrimary: '#fbf3dc', textSecondary: '#cbbb92', placeholder: '#9c8f6e', danger: '#ff8a80',
    },
    accents: ['#f4b82e', '#ff9361', '#ece5d3'],
  },
  aura: {
    label: 'Aura', scheme: 'dark', font: 'sans', radius: 14, hasEffect: true, thankYouStyle: 'ring',
    tokens: {
      bgPrimary: '#0e0b1f', bgSecondary: '#1a1535', bgTertiary: '#241d47',
      border: '#6a5fa8', borderSubtle: '#241d47',
      textPrimary: '#ece6ff', textSecondary: '#b5aae2', placeholder: '#948ac2', danger: '#ff8fa3',
    },
    accents: ['#a78bfa', '#7db4ff', '#f29ad4'],
  },
  terminal: {
    label: 'Terminal', scheme: 'dark', font: 'mono', radius: 2, hasEffect: true, thankYouStyle: 'decode',
    tokens: {
      bgPrimary: '#070b09', bgSecondary: '#0e1511', bgTertiary: '#152019',
      border: '#44704f', borderSubtle: '#152019',
      textPrimary: '#d9f5df', textSecondary: '#93bf9e', placeholder: '#729a7d', danger: '#ff8a80',
    },
    accents: ['#57d97b', '#f5b942', '#6fd9e8'],
  },
  retro: {
    label: 'Retro', scheme: 'dark', font: 'sans', radius: 6, hasEffect: true, thankYouStyle: 'sunrise',
    tokens: {
      bgPrimary: '#180c2c', bgSecondary: '#24123f', bgTertiary: '#301a52',
      border: '#8061b8', borderSubtle: '#301a52',
      textPrimary: '#fcefff', textSecondary: '#c8b0e6', placeholder: '#a48ec8', danger: '#ff9a8a',
    },
    accents: ['#ff8ac2', '#ffb45c', '#6fe0f2'],
  },
  neon: {
    label: 'Neon', scheme: 'dark', font: 'sans', radius: 10, hasEffect: true, thankYouStyle: 'glitch',
    tokens: {
      bgPrimary: '#0a0a11', bgSecondary: '#13131e', bgTertiary: '#1c1c2b',
      border: '#60608c', borderSubtle: '#1c1c2b',
      textPrimary: '#eef0ff', textSecondary: '#aeb3d4', placeholder: '#8b90b3', danger: '#ff8a80',
    },
    accents: ['#3ee6f7', '#ff5fae', '#c4f752'],
  },
};
