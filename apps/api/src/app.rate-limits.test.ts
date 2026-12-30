import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

// Own file, so these requests start from fresh in-memory limiter counts.
vi.mock('./common/db/index', () => ({
  db:      { execute: vi.fn() },
  closeDb: vi.fn(),
}));

const { createApp } = await import('./app');

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

/** POST with no refresh cookie: answered 401 without touching the database. */
const refresh = () =>
  fetch(`${baseUrl}/trpc/auth.refresh`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    '{}',
  }).then((r) => r.status);
/** POST with an invalid body: answered 400 by input validation. */
const login = () =>
  fetch(`${baseUrl}/trpc/auth.login`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    '{}',
  }).then((r) => r.status);

describe('global rate limit', () => {
  it('allows 200 requests per window, since every dashboard page load costs several', async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.headers.get('ratelimit-limit')).toBe('200');
  });
});

describe('auth rate limits', () => {
  it('lets refresh, which every dashboard page load calls, run 60 times per window', async () => {
    const statuses = [];
    for (let i = 0; i < 60; i++) statuses.push(await refresh());
    expect(statuses).not.toContain(429);
    expect(await refresh()).toBe(429);
  });

  it('keeps login on its own budget, unspent by refreshes', async () => {
    expect(await login()).not.toBe(429);
  });
});

describe('autosave rate limit', () => {
  /** POST with no access token: answered 401 without touching the database. */
  const saveDraft = () =>
    fetch(`${baseUrl}/trpc/drafts.save`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    '{}',
    });
  const globalRemaining = async () =>
    Number((await fetch(`${baseUrl}/health`)).headers.get('ratelimit-remaining'));

  it('gives drafts.save its own budget of 600 per window', async () => {
    const res = await saveDraft();
    expect(res.status).not.toBe(429);
    expect(res.headers.get('ratelimit-limit')).toBe('600');
  });

  it('does not spend the global budget, so typing cannot lock out refresh, publish and page loads', async () => {
    const before = await globalRemaining();
    for (let i = 0; i < 5; i++) await saveDraft();
    // Only the second /health request itself is counted.
    expect(await globalRemaining()).toBe(before - 1);
  });
});

describe('submission rate limit', () => {
  /** POST with an invalid body: answered 400 by input validation. */
  const submit = (path = '/trpc/responses.submit?batch=1') =>
    fetch(`${baseUrl}${path}`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    '{}',
    });

  it('does not spend the global budget, whose refusal the form cannot read', async () => {
    const remaining = async () =>
      Number((await fetch(`${baseUrl}/health`)).headers.get('ratelimit-remaining'));
    const before = await remaining();
    await submit();
    expect(await remaining()).toBe(before - 1);
  });

  it('lets a full class on one network submit, then says so in a form tRPC clients can read', async () => {
    const statuses = [];
    for (let i = 0; i < 99; i++) statuses.push((await submit()).status);
    expect(statuses).not.toContain(429);

    const refused = await submit();
    expect(refused.status).toBe(429);
    expect(await refused.json()).toMatchObject({
      error: { message: expect.stringContaining('not been sent'), data: { code: 'TOO_MANY_REQUESTS', httpStatus: 429 } },
    });

    const rest = await submit('/api/v1/responses/submit');
    expect(rest.status).toBe(429);
    expect(await rest.json()).toMatchObject({ success: false, error: expect.stringContaining('not been sent') });
  });
});
