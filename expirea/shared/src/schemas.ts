import { z } from 'zod';
import { compareCalendarDates, isValidCalendarDate } from './dates.js';
import type { CalendarDate } from './types.js';

export const calendarDateSchema = z
  .string()
  .refine(isValidCalendarDate, 'Date must be a valid YYYY-MM-DD calendar date')
  .transform((v) => v as CalendarDate);

export const safeUrlSchema = z
  .string()
  .trim()
  .url('Source URL must be a valid URL')
  .refine((url) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Source URL must use http or https');

export const guidanceSourceSchema = z.object({
  sourceName: z.string().trim().min(1, 'Source name is required').max(120),
  sourceUrl: safeUrlSchema,
});

export const guidanceStepSchema = z.object({
  order: z.number().int().min(1).max(100),
  title: z.string().trim().min(1).max(160),
  detail: z.string().trim().min(1).max(1000),
});

export const feeInfoSchema = z.object({
  amount: z.number().min(0).max(1_000_000).nullable(),
  currency: z.string().trim().min(3).max(8).default('INR'),
  notes: z.string().trim().max(400).default(''),
});

export const documentTypeBaseSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers, and hyphens'),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  region: z.string().trim().min(2).max(80),
  authority: z.string().trim().min(2).max(160),
  summary: z.string().trim().max(600).default(''),
  validityRule: z.string().trim().min(1).max(600),
  validityDays: z.number().int().positive().max(36500).nullable().default(null),
  renewalWindow: z.string().trim().min(1).max(400),
  steps: z.array(guidanceStepSchema).max(30).default([]),
  requiredItems: z.array(z.string().trim().min(1).max(200)).max(40).default([]),
  fee: feeInfoSchema,
  sources: z.array(guidanceSourceSchema).max(20).default([]),
  lastVerified: calendarDateSchema.nullable().default(null),
  status: z.enum(['verified', 'unverified']).default('unverified'),
});

export const documentTypeInputSchema = documentTypeBaseSchema.superRefine((data, ctx) => {
  if (data.status === 'verified') {
    if (data.sources.length === 0 || !data.sources[0]?.sourceUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sources'],
        message: 'A record cannot become verified without at least one sourceUrl.',
      });
    }
    if (!data.lastVerified) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lastVerified'],
        message: 'A record cannot become verified without a lastVerified date.',
      });
    }
  }
});

export const documentTypePatchSchema = documentTypeBaseSchema.partial();

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').max(160).toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(160).toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const reminderSettingsSchema = z.object({
  reminderOffsets: z
    .array(z.number().int().min(0).max(365))
    .min(1, 'Choose at least one reminder offset')
    .max(6, 'At most 6 reminder offsets are supported')
    .transform((arr) => Array.from(new Set(arr)).sort((a, b) => b - a)),
  thresholds: z
    .object({
      urgentMaxDays: z.number().int().min(1).max(180),
      upcomingMaxDays: z.number().int().min(2).max(365),
    })
    .refine((t) => t.upcomingMaxDays > t.urgentMaxDays, {
      message: 'Upcoming threshold must be greater than urgent threshold',
      path: ['upcomingMaxDays'],
    }),
});

export const userDocumentInputSchema = z
  .object({
    documentTypeId: z.string().trim().min(1, 'Choose a document type'),
    nickname: z.string().trim().min(1, 'Nickname is required').max(80),
    issueDate: calendarDateSchema,
    expiryDate: calendarDateSchema,
  })
  .strict()
  .refine((data) => compareCalendarDates(data.expiryDate, data.issueDate) > 0, {
    message: 'Expiry date must be after the issue date',
    path: ['expiryDate'],
  });

export const userDocumentPatchSchema = z
  .object({
    documentTypeId: z.string().trim().min(1).optional(),
    nickname: z.string().trim().min(1).max(80).optional(),
    issueDate: calendarDateSchema.optional(),
    expiryDate: calendarDateSchema.optional(),
  })
  .strict();

export const comparisonSnapshotItemSchema = z.object({
  documentTypeId: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  name: z.string().trim().min(1),
  category: z.string().trim().min(1),
  region: z.string().trim().min(1),
  authority: z.string().trim().min(1),
  validityRule: z.string().trim().min(1),
  renewalWindow: z.string().trim().min(1),
  feeText: z.string().trim().max(300),
  requiredItems: z.array(z.string().trim().max(200)).max(40),
  status: z.enum(['verified', 'unverified']),
  lastVerified: calendarDateSchema.nullable(),
  sources: z.array(guidanceSourceSchema).max(20),
});

export const comparisonSnapshotSchema = z.object({
  capturedAt: calendarDateSchema,
  items: z.array(comparisonSnapshotItemSchema).min(2).max(4),
});

export const recordInputSchema = z.object({
  type: z.enum(['decision', 'learning']),
  title: z.string().trim().min(2, 'Title is required').max(140),
  note: z.string().trim().min(1, 'Note is required').max(4000),
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(12)
    .default([])
    .transform((tags) => Array.from(new Set(tags.map((t) => t.toLowerCase())))),
  linkedDocumentTypeIds: z.array(z.string().trim().min(1)).max(10).default([]),
  comparisonSnapshot: comparisonSnapshotSchema.nullable().default(null),
});

export const recordPatchSchema = z.object({
  type: z.enum(['decision', 'learning']).optional(),
  title: z.string().trim().min(2).max(140).optional(),
  note: z.string().trim().min(1).max(4000).optional(),
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(12)
    .transform((tags) => Array.from(new Set(tags.map((t) => t.toLowerCase()))))
    .optional(),
  linkedDocumentTypeIds: z.array(z.string().trim().min(1)).max(10).optional(),
});

export const outdatedReportInputSchema = z.object({
  reason: z.string().trim().min(5, 'Please describe what seems outdated').max(1000),
});

export const outdatedReportStatusSchema = z.object({
  status: z.enum(['open', 'reviewed', 'resolved', 'dismissed']),
});

export const documentTypeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  category: z.string().trim().max(60).optional(),
  region: z.string().trim().max(80).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['verified', 'unverified']).optional(),
  sort: z.enum(['name', 'category', 'lastVerified', 'recent']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export const recordQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  type: z.enum(['decision', 'learning']).optional(),
  tag: z.string().trim().max(32).optional(),
});

export const slugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format'),
});
