import { THEME_REGISTRY, normalizeThemeKey } from '@repo/shared';

/** A theme's name shown in its own colours, so it reads on any page. */
export default function ThemeChip({ theme }: { theme: string }) {
  const { label, tokens, accents } = THEME_REGISTRY[normalizeThemeKey(theme)];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px]"
      style={{ background: tokens.bgPrimary, color: tokens.textPrimary, boxShadow: `inset 0 0 0 1px ${tokens.borderSubtle}` }}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: accents[0] }} />
      {label}
    </span>
  );
}
