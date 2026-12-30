import { describe, it, expect } from 'vitest';
import { createFormStore } from './formStore';

describe('form store submission id', () => {
  it('stays the same while one response is being filled in and retried', () => {
    const store = createFormStore('form');
    const id = store.getState().submissionId;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    store.getState().setAnswer('q1', 'Yes');
    store.getState().setSubmitting(true);
    store.getState().setSubmitting(false);
    expect(store.getState().submissionId).toBe(id);
  });

  it('changes once submitted, so the next person in this tab is not taken for a repeat', () => {
    const store = createFormStore('form');
    const id = store.getState().submissionId;
    store.getState().setSubmitted();
    expect(store.getState().submissionId).not.toBe(id);
  });
});
