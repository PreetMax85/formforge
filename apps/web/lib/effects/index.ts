import type { ThemeKey } from '@repo/shared';
import { aura } from './aura';
import { blossom } from './blossom';
import { neon } from './neon';
import { retro } from './retro';
import { stage } from './stage';
import { terminal } from './terminal';
import type { EffectFactory } from './types';

/** The themes with an ambient effect. Paper and minimal have none. */
export const EFFECTS: Partial<Record<ThemeKey, EffectFactory>> = { blossom, stage, aura, terminal, retro, neon };

export { createEffectEngine, type EffectEngine, type EngineHost } from './engine';
export type { Point, Rect } from './types';
