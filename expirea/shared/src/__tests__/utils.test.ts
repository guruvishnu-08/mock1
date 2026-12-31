import { describe, expect, it } from 'vitest';
import { escapeCsvCell, toCsv } from '../csv.js';
import { generateIcsCalendar } from '../ics.js';
import { documentTypeInputSchema, userDocumentInputSchema } from '../schemas.js';

describe('CSV escaping', () => {
  it('neutralizes spreadsheet formula injection prefixes', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(escapeCsvCell('-1+2')).toBe("'-1+2");
    expect(escapeCsvCell('@IMPORTXML()')).toBe("'@IMPORTXML()");
  });

  it('quotes cells containing commas, quotes, or newlines', () => {
    expect(escapeCsvCell('hello, "world"')).toBe('"hello, ""world"""');
    expect(toCsv(['Title', 'Note'], [['=1+1', 'a, b']])).toBe('Title,Note\r\n\'=1+1,"a, b"');
  });
});

describe('ICS calendar generator', () => {
  it('generates RFC 5545 all-day VALUE=DATE events', () => {
    const ics = generateIcsCalendar([
      {
        uid: 'doc-1-30@expirea',
        summary: 'Sample Document, renewal reminder',
        description: 'Line 1\nLine 2',
        date: '2026-02-28',
      },
    ]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260228');
    expect(ics).toContain('DTEND;VALUE=DATE:20260301');
    expect(ics).toContain('Sample Document\\, renewal reminder');
    expect(ics).toContain('Line 1\\nLine 2');
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('shared Zod schemas', () => {
  it('forbids marking a document type verified without sourceUrl and lastVerified', () => {
    const res = documentTypeInputSchema.safeParse({
      slug: 'sample-doc',
      name: 'Sample Doc',
      category: 'Identity',
      region: 'India',
      authority: 'Sample Authority',
      validityRule: '[SAMPLE] Rule',
      renewalWindow: '[SAMPLE] Window',
      fee: { amount: null, currency: 'INR', notes: '' },
      sources: [],
      lastVerified: null,
      status: 'verified',
    });
    expect(res.success).toBe(false);
  });

  it('requires expiry date to be after issue date for user documents', () => {
    const bad = userDocumentInputSchema.safeParse({
      documentTypeId: 'abc',
      nickname: 'My Sample',
      issueDate: '2026-05-10',
      expiryDate: '2026-05-10',
    });
    expect(bad.success).toBe(false);

    const good = userDocumentInputSchema.safeParse({
      documentTypeId: 'abc',
      nickname: 'My Sample',
      issueDate: '2026-05-10',
      expiryDate: '2026-05-11',
    });
    expect(good.success).toBe(true);
  });
});
