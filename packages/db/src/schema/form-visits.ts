import { pgTable, uuid, jsonb, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { forms } from './forms';

// One row per visit to a live form, for drop-off insights. Deliberately holds
// no answers, IP address, user agent or anything else about the person.
export const formVisits = pgTable('form_visits', {
  id:          uuid('id').primaryKey(),                  // random, chosen by the browser
  formId:      uuid('form_id').notNull().references(() => forms.id, { onDelete: 'cascade' }),
  steps:       jsonb('steps').notNull(),                  // { fieldId, ms, wording }[]
  lastFieldId: uuid('last_field_id').notNull(),
  submitted:   boolean('submitted').notNull().default(false),
  createdAt:   timestamp('created_at').notNull().defaultNow(),
  updatedAt:   timestamp('updated_at').notNull().defaultNow(),
}, (table) => [index('form_visits_form_id_created_at_idx').on(table.formId, table.createdAt)]);
