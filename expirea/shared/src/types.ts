export const APP_NAME = 'Expirea';

export const APP_DISCLAIMER =
  'Expirea is an information tool, not a government service. Verify all rules, fees, validity periods, and deadlines against official government sources.';

export type GuidanceStatus = 'verified' | 'unverified';

/**
 * Calendar date stored strictly as a YYYY-MM-DD string to avoid timezone errors.
 */
export type CalendarDate = `${number}-${number}-${number}`;

export interface GuidanceSourceMeta {
  sourceUrl: string;
  sourceName: string;
  lastVerified: CalendarDate | null;
  status: GuidanceStatus;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  date: CalendarDate;
}
