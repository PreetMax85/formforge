import { describe, it, expect } from 'vitest';
import type { RecordVisit } from '@repo/shared';
import { VisitRecorder, type VisitSnapshot } from './recorder';

function setup(resume: VisitSnapshot | null = null) {
  let time = 0;
  const sent: RecordVisit[] = [];
  let saved: VisitSnapshot | null = resume;
  const recorder = new VisitRecorder({
    slug: 's', resume, newId: () => 'new-id', now: () => time,
    save: (v) => { saved = v; }, send: (r) => sent.push(r),
  });
  return { recorder, sent, saved: () => saved, wait: (ms: number) => { time += ms; } };
}

describe('VisitRecorder', () => {
  it('adds up visible time per question, across going back, and not while hidden', () => {
    const { recorder, sent, wait } = setup();
    recorder.show('a'); wait(1000);
    recorder.show('b'); wait(500);
    recorder.pause(); wait(60_000);
    recorder.resume(); wait(500);
    recorder.show('a'); wait(200);
    recorder.submitted();
    expect(sent.at(-1)).toMatchObject({
      lastFieldId: 'a', submitted: true,
      steps: [{ fieldId: 'a', ms: 1200 }, { fieldId: 'b', ms: 1000 }],
    });
  });

  it('continues the same visit after a reload, and forgets it once submitted', () => {
    const { recorder, sent, saved } = setup({ visitId: 'old-id', steps: [{ fieldId: 'a', ms: 300 }] });
    recorder.show('a');
    expect(sent[0]).toMatchObject({ visitId: 'old-id', steps: [{ fieldId: 'a', ms: 300 }] });
    recorder.submitted();
    expect(saved()).toBeNull();
    recorder.show('b');
    expect(sent).toHaveLength(2);
  });
});
