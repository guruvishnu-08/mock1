import {
  DEFAULT_STALE_DAYS,
  DEFAULT_STATUS_THRESHOLDS,
  type CalendarDate,
  type ExpiryStatus,
  type GuidanceStatus,
  type StatusThresholds,
} from './types.js';

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function parseParts(value: string): DateParts | null {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function toUtcDayNumber(date: CalendarDate): number {
  const parts = parseParts(date);
  if (!parts) {
    throw new RangeError(`Invalid YYYY-MM-DD calendar date: "${date}"`);
  }
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY);
}

/**
 * Validates that a string is a real Gregorian calendar date in YYYY-MM-DD format.
 */
export function isValidCalendarDate(value: string): value is CalendarDate {
  return parseParts(value) !== null;
}

/**
 * Returns today's local calendar date formatted as YYYY-MM-DD.
 */
export function todayCalendarDate(now: Date = new Date()): CalendarDate {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}` as CalendarDate;
}

/**
 * Adds a whole number of calendar days to a YYYY-MM-DD date in UTC to avoid DST/timezone drift.
 */
export function addCalendarDays(date: CalendarDate, days: number): CalendarDate {
  const dayNum = toUtcDayNumber(date);
  const utc = new Date((dayNum + Math.trunc(days)) * MS_PER_DAY);
  const year = String(utc.getUTCFullYear()).padStart(4, '0');
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}` as CalendarDate;
}

/**
 * Returns (target - from) in whole calendar days.
 * Positive if target is after from, 0 if equal, negative if target is before from.
 */
export function daysBetween(from: CalendarDate, target: CalendarDate): number {
  return toUtcDayNumber(target) - toUtcDayNumber(from);
}

/**
 * Returns how many calendar days remain until expiryDate relative to referenceDate (defaults to today).
 * Expired dates return negative integers.
 */
export function daysRemaining(
  expiryDate: CalendarDate,
  referenceDate: CalendarDate = todayCalendarDate(),
): number {
  return daysBetween(referenceDate, expiryDate);
}

/**
 * Compares two YYYY-MM-DD calendar dates lexicographically (valid for zero-padded ISO calendar dates).
 */
export function compareCalendarDates(a: CalendarDate, b: CalendarDate): number {
  return toUtcDayNumber(a) - toUtcDayNumber(b);
}

/**
 * Maps remaining days to an app reminder status (NOT a legal deadline).
 * - Expired: < 0
 * - Urgent: 0 .. urgentMaxDays (default 30)
 * - Upcoming: urgentMaxDays + 1 .. upcomingMaxDays (default 90)
 * - Valid: > upcomingMaxDays
 */
export function getExpiryStatus(
  remainingDays: number,
  thresholds: StatusThresholds = DEFAULT_STATUS_THRESHOLDS,
): ExpiryStatus {
  if (remainingDays < 0) return 'expired';
  if (remainingDays <= thresholds.urgentMaxDays) return 'urgent';
  if (remainingDays <= thresholds.upcomingMaxDays) return 'upcoming';
  return 'valid';
}

/**
 * Convenience helper combining daysRemaining and getExpiryStatus.
 */
export function evaluateExpiry(
  expiryDate: CalendarDate,
  referenceDate: CalendarDate = todayCalendarDate(),
  thresholds: StatusThresholds = DEFAULT_STATUS_THRESHOLDS,
): { daysRemaining: number; status: ExpiryStatus } {
  const remaining = daysRemaining(expiryDate, referenceDate);
  return {
    daysRemaining: remaining,
    status: getExpiryStatus(remaining, thresholds),
  };
}

/**
 * Determines whether a verification date is stale relative to staleDays (default 180).
 * A null lastVerified date is treated as not yet verified (stale = false for unverified badge,
 * handled separately in the review queue).
 */
export function isStaleVerification(
  lastVerified: CalendarDate | null,
  referenceDate: CalendarDate = todayCalendarDate(),
  staleDays: number = DEFAULT_STALE_DAYS,
): boolean {
  if (!lastVerified || !isValidCalendarDate(lastVerified)) {
    return false;
  }
  return daysBetween(lastVerified, referenceDate) > staleDays;
}

/**
 * Never calculates an expiry date from an unverified rule.
 * Returns null if status is not 'verified' or validityDays is missing/invalid.
 */
export function computeSuggestedExpiry(params: {
  issueDate: CalendarDate;
  validityDays: number | null;
  status: GuidanceStatus;
}): CalendarDate | null {
  if (params.status !== 'verified') return null;
  if (params.validityDays === null || !Number.isInteger(params.validityDays) || params.validityDays <= 0) {
    return null;
  }
  if (!isValidCalendarDate(params.issueDate)) return null;
  return addCalendarDays(params.issueDate, params.validityDays);
}

/**
 * Formats a YYYY-MM-DD calendar date in a deterministic, timezone-independent label (e.g. "31 Dec 2026").
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCalendarDate(date: CalendarDate | null): string {
  if (!date) return 'Not yet verified';
  const parts = parseParts(date);
  if (!parts) return date;
  return `${String(parts.day).padStart(2, '0')} ${MONTHS[parts.month - 1]} ${parts.year}`;
}
