import { z } from 'zod';
import { contrastRatio } from './contrast';
import { DEFAULT_THEME, THEME_KEYS, THEME_REGISTRY, type ThemeKey } from './registry';

export * from './contrast';
export * from './registry';

/** Keys of themes since renamed or removed, and the theme each one shows as now. */
const LEGACY_THEME_KEYS: Readonly<Record<string, ThemeKey>> = {
  default:               'minimal',
  'ghost-of-tsushima':   'blossom',
  'karan-aujla-concert': 'stage',
  'jujutsu-kaisen':      'aura',
  matrix:                'terminal',
  synthwave:             'retro',
  cyberpunk:             'retro',
  neon:                  'retro',
};

/**
 * Turns any stored or submitted theme key into a current one: old names map to
 * their replacement and anything unknown becomes `minimal`. Every reader of a
 * theme key goes through this, so the app works before and after the rename
 * migration has run.
 */
export function normalizeThemeKey(key: unknown): ThemeKey {
  if (typeof key !== 'string') return DEFAULT_THEME;
  if ((THEME_KEYS as readonly string[]).includes(key)) return key as ThemeKey;
  return Object.hasOwn(LEGACY_THEME_KEYS, key) ? LEGACY_THEME_KEYS[key]! : DEFAULT_THEME;
}

/** Every value the database may hold for a theme, for queries that filter by one. */
export function storedThemeKeys(theme: ThemeKey): string[] {
  return [theme, ...Object.keys(LEGACY_THEME_KEYS).filter((k) => LEGACY_THEME_KEYS[k] === theme)];
}

/** The only two things a creator can change about a theme. */
export const ThemeSettingsSchema = z.object({
  accent: z.string().max(7).optional(),
  effect: z.boolean(),
});

export type ThemeSettings = z.infer<typeof ThemeSettingsSchema>;

export const DEFAULT_THEME_SETTINGS: ThemeSettings = { effect: true };

/** Reads the `theme_settings` column, which is NULL for forms that never set it. */
export function parseThemeSettings(value: unknown): ThemeSettings {
  const parsed = ThemeSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_THEME_SETTINGS;
}

/** The accent to paint with: the creator's choice if the theme allows it. */
export function resolveAccent(theme: ThemeKey, accent?: string | null): string {
  const { accents } = THEME_REGISTRY[theme];
  return accent && accents.includes(accent) ? accent : accents[0];
}

/** The more readable of near-black and white for text sitting on `accent`. */
export function inkOn(accent: string): string {
  const dark = '#0c0c0e';
  const light = '#ffffff';
  return contrastRatio(dark, accent) >= contrastRatio(light, accent) ? dark : light;
}

const FONTS = {
  sans:  { display: "var(--font-display), 'Space Grotesk', sans-serif", body: "var(--font-sans), 'Inter', sans-serif" },
  serif: { display: "var(--font-form-serif), Georgia, serif",          body: "var(--font-form-serif), Georgia, serif" },
  mono:  { display: "var(--font-mono), ui-monospace, monospace",       body: "var(--font-mono), ui-monospace, monospace" },
} as const;

/** CSS custom properties that dress a form in a theme. */
export function themeCssVariables(theme: ThemeKey, accent?: string | null): Record<`--${string}`, string> {
  const { tokens, font, radius } = THEME_REGISTRY[theme];
  const chosen = resolveAccent(theme, accent);
  return {
    '--bg-primary':     tokens.bgPrimary,
    '--bg-secondary':   tokens.bgSecondary,
    '--bg-tertiary':    tokens.bgTertiary,
    '--border':         tokens.border,
    '--border-subtle':  tokens.borderSubtle,
    '--text-primary':   tokens.textPrimary,
    '--text-secondary': tokens.textSecondary,
    '--placeholder':    tokens.placeholder,
    '--danger':         tokens.danger,
    '--text-accent':    chosen,
    '--accent':         chosen,
    '--accent-ink':     inkOn(chosen),
    '--form-display':   FONTS[font].display,
    '--form-body':      FONTS[font].body,
    '--form-radius':    `${radius}px`,
  };
}
