import { describe, expect, it } from 'vitest';
import {
  addCalendarDays,
  compareCalendarDates,
  computeSuggestedExpiry,
  daysRemaining,
  evaluateExpiry,
  formatCalendarDate,
  getExpiryStatus,
  isStaleVerification,
  isValidCalendarDate,
  todayCalendarDate,
} from '../dates.js';

describe('calendar date helpers', () => {
  it('accepts valid YYYY-MM-DD dates including leap day', () => {
    expect(isValidCalendarDate('2026-12-31')).toBe(true);
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2000-02-29')).toBe(true);
  });

  it('rejects invalid dates and non-YYYY-MM-DD formats', () => {
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('1900-02-29')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
    expect(isValidCalendarDate('31-12-2026')).toBe(false);
    expect(isValidCalendarDate('2026-12-31T00:00:00Z')).toBe(false);
  });

  it('formats a Date into a YYYY-MM-DD string using local calendar parts', () => {
    const sample = new Date(2026, 0, 5);
    expect(todayCalendarDate(sample)).toBe('2026-01-05');
  });

  it('handles today, yesterday, tomorrow, and month ends accurately', () => {
    expect(daysRemaining('2026-05-10', '2026-05-10')).toBe(0);
    expect(daysRemaining('2026-05-09', '2026-05-10')).toBe(-1);
    expect(daysRemaining('2026-05-11', '2026-05-10')).toBe(1);
    expect(addCalendarDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addCalendarDays('2026-01-31', 28)).toBe('2026-02-28');
    expect(addCalendarDays('2026-01-31', 29)).toBe('2026-03-01');
    expect(addCalendarDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('handles leap year transitions cleanly', () => {
    expect(addCalendarDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addCalendarDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(daysRemaining('2024-03-01', '2024-02-28')).toBe(2);
    expect(daysRemaining('2025-03-01', '2025-02-28')).toBe(1);
  });

  it('maps days remaining to configurable status thresholds', () => {
    expect(getExpiryStatus(-1)).toBe('expired');
    expect(getExpiryStatus(0)).toBe('urgent');
    expect(getExpiryStatus(30)).toBe('urgent');
    expect(getExpiryStatus(31)).toBe('upcoming');
    expect(getExpiryStatus(90)).toBe('upcoming');
    expect(getExpiryStatus(91)).toBe('valid');

    const custom = { urgentMaxDays: 14, upcomingMaxDays: 60 };
    expect(getExpiryStatus(15, custom)).toBe('upcoming');
    expect(getExpiryStatus(60, custom)).toBe('upcoming');
    expect(getExpiryStatus(61, custom)).toBe('valid');
  });

  it('evaluates expiry and compares dates without timezone drift', () => {
    expect(evaluateExpiry('2026-12-31', '2026-12-01')).toEqual({
      daysRemaining: 30,
      status: 'urgent',
    });
    expect(compareCalendarDates('2026-01-01', '2026-01-02')).toBeLessThan(0);
    expect(compareCalendarDates('2026-01-02', '2026-01-02')).toBe(0);
  });

  it('detects stale verification dates using configurable window', () => {
    expect(isStaleVerification(null, '2026-12-31', 180)).toBe(false);
    expect(isStaleVerification('2026-07-04', '2026-12-31', 180)).toBe(false);
    expect(isStaleVerification('2026-07-03', '2026-12-31', 180)).toBe(true);
  });

  it('never calculates expiry date from an unverified rule', () => {
    expect(
      computeSuggestedExpiry({
        issueDate: '2026-01-01',
        validityDays: 365,
        status: 'unverified',
      }),
    ).toBeNull();

    expect(
      computeSuggestedExpiry({
        issueDate: '2026-01-01',
        validityDays: 365,
        status: 'verified',
      }),
    ).toBe('2027-01-01');
  });

  it('formats dates cleanly', () => {
    expect(formatCalendarDate(null)).toBe('Not yet verified');
    expect(formatCalendarDate('2026-12-31')).toBe('31 Dec 2026');
  });
});
