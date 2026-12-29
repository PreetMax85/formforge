import { describe, it, expect, vi } from 'vitest';

vi.mock('../../common/db/index', () => ({ db: {}, closeDb: vi.fn() }));

const { mergeSteps } = await import('./insights.service');

describe('mergeSteps', () => {
  it('is unchanged by a late, older report', () => {
    const newer = [{ fieldId: 'a', ms: 900, wording: 'A' }, { fieldId: 'b', ms: 400, wording: 'B' }];
    const older = [{ fieldId: 'a', ms: 300, wording: 'A reworded' }];
    expect(mergeSteps(newer, older)).toEqual(newer);
  });
});
