export const APP_NAME = 'Expirea';

export const APP_DISCLAIMER =
  'Expirea is an information tool, not a government service. Verify all rules, fees, validity periods, and deadlines against official government sources.';

export const REMINDER_DISCLAIMER =
  'Status thresholds and reminders are app guidance only, not legal deadlines.';

export const PRIVACY_NOTICE_SHORT =
  'Do not enter document numbers, ID scans, or Aadhaar/PAN/passport numbers anywhere in Expirea.';

export const DEFAULT_STATUS_THRESHOLDS = {
  urgentMaxDays: 30,
  upcomingMaxDays: 90,
} as const;

export const DEFAULT_REMINDER_OFFSETS = [90, 30, 7] as const;

export const DEFAULT_STALE_DAYS = 180;

export const MAX_COMPARE_ITEMS = 4;
export const MIN_COMPARE_ITEMS = 2;

export type GuidanceStatus = 'verified' | 'unverified';

export type ExpiryStatus = 'expired' | 'urgent' | 'upcoming' | 'valid';

export type BadgeStatus = ExpiryStatus | GuidanceStatus;

export type UserRole = 'user' | 'admin';

export type RecordType = 'decision' | 'learning';

export type OutdatedReportStatus = 'open' | 'reviewed' | 'resolved' | 'dismissed';

/**
 * Calendar date stored strictly as a YYYY-MM-DD string to avoid timezone errors.
 */
export type CalendarDate = `${number}-${number}-${number}`;

export interface StatusThresholds {
  urgentMaxDays: number;
  upcomingMaxDays: number;
}

export interface GuidanceSource {
  sourceName: string;
  sourceUrl: string;
}

export interface FeeInfo {
  amount: number | null;
  currency: string;
  notes: string;
}

export interface GuidanceStep {
  order: number;
  title: string;
  detail: string;
}

export interface DocumentTypeDTO {
  id: string;
  slug: string;
  name: string;
  category: string;
  region: string;
  authority: string;
  summary: string;
  validityRule: string;
  validityDays: number | null;
  renewalWindow: string;
  steps: GuidanceStep[];
  requiredItems: string[];
  fee: FeeInfo;
  sources: GuidanceSource[];
  lastVerified: CalendarDate | null;
  status: GuidanceStatus;
  archived: boolean;
  isStale: boolean;
  updatedAt: string;
}

export interface GuidanceSourceMeta {
  sourceUrl: string;
  sourceName: string;
  lastVerified: CalendarDate | null;
  status: GuidanceStatus;
}

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  reminderOffsets: number[];
  thresholds: StatusThresholds;
  createdAt: string;
}

export interface UserDocumentDTO {
  id: string;
  documentTypeId: string;
  documentTypeSlug: string;
  documentTypeName: string;
  documentTypeCategory: string;
  documentTypeStatus: GuidanceStatus;
  documentTypeLastVerified: CalendarDate | null;
  nickname: string;
  issueDate: CalendarDate;
  expiryDate: CalendarDate;
  daysRemaining: number;
  status: ExpiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ComparisonSnapshotItem {
  documentTypeId: string;
  slug: string;
  name: string;
  category: string;
  region: string;
  authority: string;
  validityRule: string;
  renewalWindow: string;
  feeText: string;
  requiredItems: string[];
  status: GuidanceStatus;
  lastVerified: CalendarDate | null;
  sources: GuidanceSource[];
}

export interface ComparisonSnapshot {
  capturedAt: CalendarDate;
  items: ComparisonSnapshotItem[];
}

export interface RecordDTO {
  id: string;
  type: RecordType;
  title: string;
  note: string;
  tags: string[];
  linkedDocumentTypeIds: string[];
  linkedDocumentTypeNames: string[];
  comparisonSnapshot: ComparisonSnapshot | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderDTO {
  id: string;
  userDocumentId: string;
  documentNickname: string;
  documentTypeName: string;
  documentTypeSlug: string;
  offsetDays: number;
  triggerDate: CalendarDate;
  expiryDate: CalendarDate;
  daysRemaining: number;
  status: ExpiryStatus;
  dismissed: boolean;
  createdAt: string;
}

export interface OutdatedReportDTO {
  id: string;
  documentTypeId: string;
  documentTypeSlug: string;
  documentTypeName: string;
  reason: string;
  status: OutdatedReportStatus;
  createdAt: string;
}

export interface AuditLogDTO {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  changes: Record<string, { before: unknown; after: unknown }>;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  date: CalendarDate;
  db: 'connected' | 'disconnected' | 'unconfigured';
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
