import { describe, expect, it } from 'vitest';
import { isValidCalendarDate, todayCalendarDate } from '../dates.js';

describe('calendar date helpers', () => {
  it('accepts valid YYYY-MM-DD dates including leap day', () => {
    expect(isValidCalendarDate('2026-12-31')).toBe(true);
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
  });

  it('rejects invalid dates and non-YYYY-MM-DD formats', () => {
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
    expect(isValidCalendarDate('31-12-2026')).toBe(false);
    expect(isValidCalendarDate('2026-12-31T00:00:00Z')).toBe(false);
  });

  it('formats a Date into a YYYY-MM-DD string using local calendar parts', () => {
    const sample = new Date(2026, 0, 5);
    expect(todayCalendarDate(sample)).toBe('2026-01-05');
  });
});
