export interface DropoffRow {
  field_id:       string;
  field_label:    string;
  field_order:    number;
  response_count: number;
  /**
   * Percentage of the previous field's answer count that answered this one
   * (100 for the first field). Null when there is nothing to compare against:
   * the first field has no answers, or the previous field has none.
   */
  retention_pct:  number | null;
}

export interface FunnelStage {
  stage:          'viewed' | 'started' | 'halfway' | 'submitted';
  count:          number;
  conversionRate: number;
}

/** Icon keys the dashboard knows how to draw (see INSIGHT_ICONS). */
export type FormInsightIcon =
  | 'trending-up'
  | 'trending-down'
  | 'alert-circle'
  | 'zap'
  | 'activity'
  | 'info';

export interface FormInsight {
  type:    'positive' | 'warning' | 'neutral';
  icon:    FormInsightIcon;
  message: string;
}

export interface FormStats {
  completionRate:           number;
  recentResponses:          number;
  previousResponses:        number;
  avgDropoffRate:           number;
  avgFieldsAnswered:        number;
  totalFields:              number;
  totalUnconditionalFields: number;
  fieldDropoffs?:           DropoffRow[];
}

export interface FormAnalyticsStats extends FormStats {
  totalResponses: number;
}

/**
 * Per-option breakdown for a single select / multi-select / dropdown /
 * checkbox / rating field. Each entry is one option value + how many
 * respondents picked it.
 */
export interface OptionBreakdown {
  fieldId:    string;
  fieldLabel: string;
  fieldType:  string;
  options:    { value: string; count: number }[];
}

/** How one wording of a question has done. */
export interface WordingResult {
  reached: number;
  /** Visits that ended on this question without submitting. */
  left: number;
}

export interface QuestionDropoff extends WordingResult {
  fieldId: string;
  label: string;
  /** Position in the form, from 1. */
  number: number;
  /** 95% range for the share who leave here, as fractions; null if nobody got this far. */
  leaveRange: { low: number; high: number } | null;
  /** Median visible time on the question; null without a measurement. */
  medianMs: number | null;
  /** Visits that saw an earlier wording of this question, if it has been reworded. */
  earlier: WordingResult | null;
}

export interface DropoffInsights {
  /** Visits counted: submitted, or quiet long enough to be over. */
  visits: number;
  submitted: number;
  /** Recent visits left out because the person may still be answering. */
  inProgress: number;
  /** Visits needed before a question is named as the worst. */
  minimumVisits: number;
  /** The question losing the most people, or null if nobody has left. */
  worstFieldId: string | null;
  questions: QuestionDropoff[];
}
