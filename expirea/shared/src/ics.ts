import { addCalendarDays } from './dates.js';
import type { CalendarDate } from './types.js';

export interface IcsEventInput {
  uid: string;
  summary: string;
  description: string;
  date: CalendarDate;
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\n');
}

function compactDate(date: CalendarDate): string {
  return date.replaceAll('-', '');
}

/**
 * Generates an RFC 5545 all-day iCalendar (.ics) file using VALUE=DATE
 * so calendar imports never shift by timezone.
 */
export function generateIcsCalendar(events: IcsEventInput[], calendarName = 'Expirea Reminders'): string {
  const dtStamp = '20260101T000000Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Expirea//Document Expiry Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ];

  for (const event of events) {
    const endDate = addCalendarDays(event.date, 1);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeIcsText(event.uid)}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${compactDate(event.date)}`,
      `DTEND;VALUE=DATE:${compactDate(endDate)}`,
      `SUMMARY:${escapeIcsText(event.summary)}`,
      `DESCRIPTION:${escapeIcsText(event.description)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
