import { describe, it, expect, vi } from 'vitest';

vi.mock('../../common/db/index', () => ({ db: {}, closeDb: vi.fn() }));

const { needsNewSlug } = await import('./drafts.service');

describe('needsNewSlug', () => {
  it('replaces the placeholder link on the first publish only', () => {
    expect(needsNewSlug('untitled-form', 'Supper club', false)).toBe(true);
    expect(needsNewSlug('untitled-form-upic', 'Supper club', false)).toBe(true);
    expect(needsNewSlug('untitled-form', 'Supper club', true)).toBe(false);
  });

  it('keeps a chosen link, and the placeholder while the title gives nothing better', () => {
    expect(needsNewSlug('my-party', 'Supper club', false)).toBe(false);
    expect(needsNewSlug('untitled-form', 'Untitled Form', false)).toBe(false);
    expect(needsNewSlug('untitled-form', 'रात का खाना', false)).toBe(false);
  });
});
