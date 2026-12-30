import { z } from 'zod';
import { DEFAULT_THEME, normalizeThemeKey } from '../themes/index';

/** A theme key as submitted by a client; old and unknown names are normalised. */
export const ThemeKeySchema = z.string().max(100).transform(normalizeThemeKey);

export const CreateFormSchema = z.object({
  title:       z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  slug:        z.string().min(3).max(100)
                 .regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, hyphens')
                 .optional(),
  theme:       ThemeKeySchema.default(DEFAULT_THEME),
});

export const UpdateFormSchema = z.object({
  id:              z.string().uuid(),
  slug:            z.string().min(3).max(100).regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, hyphens').optional(),
  visibility:      z.enum(['public', 'unlisted']).optional(),
  notifyCreator:   z.boolean().optional(),
  showProgressBar: z.boolean().optional(),
  /** Null removes the limit; left out, it stays as it is. The same goes for expiresAt. */
  maxResponses:    z.number().int().positive().nullable().optional(),
  expiresAt:       z.string().datetime().nullable().optional(),
});

export const PublishFormSchema = z.object({
  id:         z.string().uuid(),
  visibility: z.enum(['public', 'unlisted']),
});

export const ExploreSchema = z.object({
  search: z.string().max(100).optional(),
  theme:  ThemeKeySchema.optional(),
  limit:  z.number().min(1).max(50).default(20),
  cursor: z.string().optional(),
});
