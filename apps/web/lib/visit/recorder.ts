import { MAX_STEP_MS, type RecordVisit } from '@repo/shared';

export interface VisitSnapshot {
  // Steps are in the order the questions were first reached.
  visitId: string;
  steps: { fieldId: string; ms: number }[];
}

interface RecorderOptions {
  slug: string;
  /** A snapshot saved before a reload, so one visit is not counted twice. */
  resume: VisitSnapshot | null;
  newId(): string;
  now(): number;
  /** `null` once the visit has ended in a submission. */
  save(snapshot: VisitSnapshot | null): void;
  send(report: RecordVisit): void;
}

/**
 * Keeps the visible time spent on each question and reports it. It sees
 * question ids and durations only, never answers.
 */
export class VisitRecorder {
  private visit: VisitSnapshot;
  private current: string | null = null;
  private since: number | null = null;
  private done = false;

  constructor(private readonly options: RecorderOptions) {
    this.visit = options.resume ?? { visitId: options.newId(), steps: [] };
  }

  /** The respondent is now looking at this question. */
  show(fieldId: string): void {
    if (this.done || fieldId === this.current) return;
    this.count();
    this.current = fieldId;
    if (!this.visit.steps.some((s) => s.fieldId === fieldId)) this.visit.steps.push({ fieldId, ms: 0 });
    this.report(false);
  }

  /** The tab is hidden or closing: stop the clock and report what we have. */
  pause(): void {
    if (this.done || this.since === null) return;
    this.count();
    this.since = null;
    this.report(false);
  }

  resume(): void {
    if (!this.done && this.current !== null) this.since ??= this.options.now();
  }

  submitted(): void {
    if (this.done) return;
    this.count();
    this.report(true);
    this.done = true;
    this.options.save(null);
  }

  private count(): void {
    const step = this.visit.steps.find((s) => s.fieldId === this.current);
    if (step && this.since !== null) step.ms = Math.min(MAX_STEP_MS, Math.round(step.ms + this.options.now() - this.since));
    this.since = this.options.now();
  }

  private report(submitted: boolean): void {
    if (this.current === null) return;
    this.options.save(this.visit);
    this.options.send({
      slug: this.options.slug,
      visitId: this.visit.visitId,
      steps: this.visit.steps.map((s) => ({ ...s })),
      submitted,
    });
  }
}
