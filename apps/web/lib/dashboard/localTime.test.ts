import { afterEach, describe, expect, it } from 'vitest';
import { fromLocalInput, toLocalInput } from './localTime';

describe('datetime-local values', () => {
  const zone = process.env.TZ;
  afterEach(() => { process.env.TZ = zone; });

  it.each(['Asia/Kolkata', 'America/New_York', 'UTC'])('keeps the same moment through repeated saves in %s', (tz) => {
    process.env.TZ = tz;
    let value = '2027-01-10T18:00';
    for (let i = 0; i < 3; i++) value = toLocalInput(fromLocalInput(value)!);
    expect(value).toBe('2027-01-10T18:00');
  });

  it('shows a stored time in the viewer’s timezone', () => {
    process.env.TZ = 'Asia/Kolkata';
    expect(toLocalInput('2027-01-10T12:30:00.000Z')).toBe('2027-01-10T18:00');
  });

  it('reads an empty field as no date', () => {
    expect(fromLocalInput('')).toBeNull();
  });
});
