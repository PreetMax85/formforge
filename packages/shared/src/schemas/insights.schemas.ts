import { z } from 'zod';
import { MAX_DRAFT_FIELDS } from './drafts.schemas';

/** Longest visible time counted for one question: a tab left open is not hesitation. */
export const MAX_STEP_MS = 10 * 60 * 1000;

/**
 * What the public form reports about one visit. No answers and nothing about
 * the person: a random id, which questions were shown and for how long.
 */
export const RecordVisitSchema = z.object({
  slug:      z.string().max(100),
  visitId:   z.string().uuid(),
  steps:     z.array(z.object({
    fieldId: z.string().uuid(),
    ms:      z.number().int().min(0).max(MAX_STEP_MS),
  })).min(1).max(MAX_DRAFT_FIELDS),
  /** The question on screen at the time of the report. */
  lastFieldId: z.string().uuid(),
  submitted:   z.boolean(),
});

export type RecordVisit = z.infer<typeof RecordVisitSchema>;
