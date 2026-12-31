import {
  DEFAULT_REMINDER_OFFSETS,
  DEFAULT_STALE_DAYS,
  DEFAULT_STATUS_THRESHOLDS,
  evaluateExpiry,
  isStaleVerification,
  todayCalendarDate,
  type AuditLogDTO,
  type CalendarDate,
  type DocumentTypeDTO,
  type GuidanceStatus,
  type OutdatedReportDTO,
  type RecordDTO,
  type ReminderDTO,
  type StatusThresholds,
  type UserDTO,
  type UserDocumentDTO,
} from '@expirea/shared';
import type { UserDoc } from '../models/user.model.js';
import type { DocumentTypeDoc } from '../models/documentType.model.js';
import type { UserDocumentDoc } from '../models/userDocument.model.js';
import type { RecordDoc } from '../models/record.model.js';
import type { ReminderDoc } from '../models/reminder.model.js';
import type { AuditLogDoc } from '../models/auditLog.model.js';

export function mapUser(user: UserDoc): UserDTO {
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role as 'user' | 'admin',
    reminderOffsets:
      Array.isArray(user.reminderOffsets) && user.reminderOffsets.length > 0
        ? [...user.reminderOffsets]
        : [...DEFAULT_REMINDER_OFFSETS],
    thresholds: {
      urgentMaxDays: user.thresholds?.urgentMaxDays ?? DEFAULT_STATUS_THRESHOLDS.urgentMaxDays,
      upcomingMaxDays:
        user.thresholds?.upcomingMaxDays ?? DEFAULT_STATUS_THRESHOLDS.upcomingMaxDays,
    },
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function mapDocumentType(
  doc: DocumentTypeDoc,
  staleDays = DEFAULT_STALE_DAYS,
  referenceDate: CalendarDate = todayCalendarDate(),
): DocumentTypeDTO {
  const lastVerified = (doc.lastVerified ?? null) as CalendarDate | null;
  const status = (doc.status ?? 'unverified') as GuidanceStatus;
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    category: doc.category,
    region: doc.region,
    authority: doc.authority,
    summary: doc.summary ?? '',
    validityRule: doc.validityRule,
    validityDays: doc.validityDays ?? null,
    renewalWindow: doc.renewalWindow,
    steps: (doc.steps ?? []).map((s) => ({
      order: s.order,
      title: s.title,
      detail: s.detail,
    })),
    requiredItems: [...(doc.requiredItems ?? [])],
    fee: {
      amount: doc.fee?.amount ?? null,
      currency: doc.fee?.currency ?? 'INR',
      notes: doc.fee?.notes ?? '',
    },
    sources: (doc.sources ?? []).map((s) => ({
      sourceName: s.sourceName,
      sourceUrl: s.sourceUrl,
    })),
    lastVerified,
    status,
    archived: Boolean(doc.archived),
    isStale: status === 'verified' && isStaleVerification(lastVerified, referenceDate, staleDays),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function mapUserDocument(
  doc: UserDocumentDoc,
  docType: Pick<DocumentTypeDoc, 'slug' | 'name' | 'category' | 'status' | 'lastVerified'> | null,
  thresholds: StatusThresholds = DEFAULT_STATUS_THRESHOLDS,
  referenceDate: CalendarDate = todayCalendarDate(),
): UserDocumentDTO {
  const evaluation = evaluateExpiry(doc.expiryDate as CalendarDate, referenceDate, thresholds);
  return {
    id: String(doc._id),
    documentTypeId: String(doc.documentTypeId),
    documentTypeSlug: docType?.slug ?? 'unknown',
    documentTypeName: docType?.name ?? 'Unknown document',
    documentTypeCategory: docType?.category ?? 'General',
    documentTypeStatus: (docType?.status ?? 'unverified') as GuidanceStatus,
    documentTypeLastVerified: (docType?.lastVerified ?? null) as CalendarDate | null,
    nickname: doc.nickname,
    issueDate: doc.issueDate as CalendarDate,
    expiryDate: doc.expiryDate as CalendarDate,
    daysRemaining: evaluation.daysRemaining,
    status: evaluation.status,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function mapRecord(
  doc: RecordDoc,
  docTypeNameMap: Map<string, string>,
): RecordDTO {
  const ids = (doc.linkedDocumentTypeIds ?? []).map((id) => String(id));
  const snapshot = doc.comparisonSnapshot
    ? {
        capturedAt: doc.comparisonSnapshot.capturedAt as CalendarDate,
        items: (doc.comparisonSnapshot.items ?? []).map((item) => ({
          documentTypeId: item.documentTypeId,
          slug: item.slug,
          name: item.name,
          category: item.category,
          region: item.region,
          authority: item.authority,
          validityRule: item.validityRule,
          renewalWindow: item.renewalWindow,
          feeText: item.feeText ?? '',
          requiredItems: [...(item.requiredItems ?? [])],
          status: item.status as GuidanceStatus,
          lastVerified: (item.lastVerified ?? null) as CalendarDate | null,
          sources: (item.sources ?? []).map((s) => ({
            sourceName: s.sourceName,
            sourceUrl: s.sourceUrl,
          })),
        })),
      }
    : null;

  return {
    id: String(doc._id),
    type: doc.type as 'decision' | 'learning',
    title: doc.title,
    note: doc.note,
    tags: [...(doc.tags ?? [])],
    linkedDocumentTypeIds: ids,
    linkedDocumentTypeNames: ids.map((id) => docTypeNameMap.get(id) ?? 'Document'),
    comparisonSnapshot: snapshot,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function mapReminder(
  reminder: ReminderDoc,
  userDoc: Pick<UserDocumentDoc, 'nickname'> | null,
  docType: Pick<DocumentTypeDoc, 'name' | 'slug'> | null,
  thresholds: StatusThresholds = DEFAULT_STATUS_THRESHOLDS,
  referenceDate: CalendarDate = todayCalendarDate(),
): ReminderDTO {
  const evaluation = evaluateExpiry(reminder.expiryDate as CalendarDate, referenceDate, thresholds);
  return {
    id: String(reminder._id),
    userDocumentId: String(reminder.userDocumentId),
    documentNickname: userDoc?.nickname ?? 'Tracked document',
    documentTypeName: docType?.name ?? 'Document',
    documentTypeSlug: docType?.slug ?? '',
    offsetDays: reminder.offsetDays,
    triggerDate: reminder.triggerDate as CalendarDate,
    expiryDate: reminder.expiryDate as CalendarDate,
    daysRemaining: evaluation.daysRemaining,
    status: evaluation.status,
    dismissed: Boolean(reminder.dismissed),
    createdAt: reminder.createdAt
      ? new Date(reminder.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

export function mapOutdatedReport(
  report: {
    _id: unknown;
    documentTypeId: unknown;
    reason: string;
    status: string;
    createdAt?: Date;
  },
  docType: Pick<DocumentTypeDoc, 'slug' | 'name'> | null,
): OutdatedReportDTO {
  return {
    id: String(report._id),
    documentTypeId: String(report.documentTypeId),
    documentTypeSlug: docType?.slug ?? 'unknown',
    documentTypeName: docType?.name ?? 'Unknown document',
    reason: report.reason,
    status: report.status as OutdatedReportDTO['status'],
    createdAt: report.createdAt ? new Date(report.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function mapAuditLog(log: AuditLogDoc): AuditLogDTO {
  return {
    id: String(log._id),
    actorId: String(log.actorId),
    actorEmail: log.actorEmail,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    targetLabel: log.targetLabel,
    changes: (log.changes ?? {}) as Record<string, { before: unknown; after: unknown }>,
    createdAt: log.createdAt ? new Date(log.createdAt).toISOString() : new Date().toISOString(),
  };
}
