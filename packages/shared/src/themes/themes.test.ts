import { describe, it, expect } from 'vitest';
import {
  THEME_KEYS, THEME_REGISTRY, contrastRatio, inkOn, normalizeThemeKey,
  parseThemeSettings, resolveAccent, storedThemeKeys,
} from './index';

describe.each(THEME_KEYS)('theme %s contrast', (key) => {
  const { tokens, accents } = THEME_REGISTRY[key];
  const surfaces = [tokens.bgPrimary, tokens.bgSecondary];

  it('keeps text, secondary text, placeholder and error text at 4.5:1', () => {
    for (const bg of surfaces) {
      for (const role of ['textPrimary', 'textSecondary', 'placeholder', 'danger'] as const) {
        expect(contrastRatio(tokens[role], bg), `${role} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps borders at 3:1', () => {
    for (const bg of surfaces) {
      expect(contrastRatio(tokens.border, bg), `border on ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(accents)('keeps accent %s readable, and text on it readable', (accent) => {
    expect(contrastRatio(inkOn(accent), accent)).toBeGreaterThanOrEqual(4.5);
    // The accent is also used as small text (step counter, links).
    for (const bg of surfaces) {
      expect(contrastRatio(accent, bg), `accent on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('normalizeThemeKey', () => {
  it('maps every old key, keeps new ones and falls back to minimal', () => {
    expect(
      ['ghost-of-tsushima', 'karan-aujla-concert', 'jujutsu-kaisen', 'matrix', 'synthwave', 'cyberpunk', 'neon', 'default', 'minimal'].map(normalizeThemeKey),
    ).toEqual(['blossom', 'stage', 'aura', 'terminal', 'retro', 'retro', 'retro', 'minimal', 'minimal']);
    expect(normalizeThemeKey('aura')).toBe('aura');
    for (const junk of ['nope', 'toString', '__proto__', '', null, undefined, 7]) {
      expect(normalizeThemeKey(junk)).toBe('minimal');
    }
  });

  it('lets a theme filter find rows stored under the old key', () => {
    expect(storedThemeKeys('minimal').sort()).toEqual(['default', 'minimal']);
    expect(storedThemeKeys('blossom')).toEqual(['blossom', 'ghost-of-tsushima']);
    expect(storedThemeKeys('retro')).toEqual(['retro', 'synthwave', 'cyberpunk', 'neon']);
  });
});

describe('creator settings', () => {
  it('ignores an accent the theme does not offer', () => {
    expect(resolveAccent('aura', '#7db4ff')).toBe('#7db4ff');
    expect(resolveAccent('paper', '#7db4ff')).toBe(THEME_REGISTRY.paper.accents[0]);
  });

  it('reads a NULL or malformed column as the defaults', () => {
    expect(parseThemeSettings(null)).toEqual({ effect: true });
    expect(parseThemeSettings({ effect: 'yes' })).toEqual({ effect: true });
    expect(parseThemeSettings({ effect: false, accent: '#7db4ff' })).toEqual({ effect: false, accent: '#7db4ff' });
  });
});
