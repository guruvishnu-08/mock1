import { Router } from 'express';
import mongoose from 'mongoose';
import {
  documentTypeInputSchema,
  documentTypePatchSchema,
  outdatedReportStatusSchema,
  todayCalendarDate,
} from '@expirea/shared';
import { DocumentTypeModel, type DocumentTypeDoc } from '../models/documentType.model.js';
import { AuditLogModel, type AuditLogDoc } from '../models/auditLog.model.js';
import { OutdatedReportModel } from '../models/outdatedReport.model.js';
import { requireAdmin, requireCsrf, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { mapAuditLog, mapDocumentType, mapOutdatedReport } from '../utils/mappers.js';
import type { AppEnv } from '../config/env.js';

const RULE_FIELDS = [
  'validityRule',
  'validityDays',
  'renewalWindow',
  'fee',
  'steps',
  'requiredItems',
  'authority',
  'region',
] as const;

export function createAdminRouter(env: AppEnv) {
  const router = Router();
  router.use(requireAdmin);

  async function writeAudit(params: {
    actor: { _id: mongoose.Types.ObjectId; email: string };
    action: string;
    targetId: string;
    targetLabel: string;
    changes: Record<string, { before: unknown; after: unknown }>;
  }) {
    await AuditLogModel.create({
      actorId: params.actor._id,
      actorEmail: params.actor.email,
      action: params.action,
      targetType: 'DocumentType',
      targetId: params.targetId,
      targetLabel: params.targetLabel,
      changes: params.changes,
    });
  }

  router.get('/document-types', async (_req, res, next) => {
    try {
      const docs = (await DocumentTypeModel.find()
        .sort({ archived: 1, name: 1 })
        .lean()) as unknown as DocumentTypeDoc[];
      res.json({
        items: docs.map((d) => mapDocumentType(d, env.STALE_DAYS)),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/review-queue', async (_req, res, next) => {
    try {
      const today = todayCalendarDate();
      const docs = (await DocumentTypeModel.find({ archived: false })
        .sort({ status: 1, lastVerified: 1, name: 1 })
        .lean()) as unknown as DocumentTypeDoc[];
      const mapped = docs.map((d) => mapDocumentType(d, env.STALE_DAYS, today));
      const queue = mapped.filter((d) => d.status === 'unverified' || d.isStale);

      res.json({
        staleDays: env.STALE_DAYS,
        items: queue,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/document-types', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = documentTypeInputSchema.parse(req.body);
      const created = await DocumentTypeModel.create(parsed);

      await writeAudit({
        actor: req.user!,
        action: 'create',
        targetId: String(created._id),
        targetLabel: created.name,
        changes: {
          status: { before: null, after: created.status },
          slug: { before: null, after: created.slug },
        },
      });

      res.status(201).json({
        item: mapDocumentType(created as DocumentTypeDoc, env.STALE_DAYS),
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/document-types/:id', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest('Invalid documentType ID');
      }
      const existing = await DocumentTypeModel.findById(id);
      if (!existing) {
        throw AppError.notFound('Document type not found');
      }

      const parsed = documentTypePatchSchema.parse(req.body);
      const changes: Record<string, { before: unknown; after: unknown }> = {};

      let ruleFieldChanged = false;
      for (const key of Object.keys(parsed) as (keyof typeof parsed)[]) {
        const nextVal = parsed[key];
        if (nextVal === undefined) continue;
        const prevVal = (existing as unknown as Record<string, unknown>)[key];
        if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
          changes[key] = { before: prevVal, after: nextVal };
          (existing as unknown as Record<string, unknown>)[key] = nextVal;
          if ((RULE_FIELDS as readonly string[]).includes(key)) {
            ruleFieldChanged = true;
          }
        }
      }

      // Phase 20 rule: editing a rule or fee resets a verified record to unverified
      // unless the caller explicitly re-verifies with valid sourceUrl and lastVerified.
      const explicitlyVerifying =
        parsed.status === 'verified' &&
        Boolean(existing.lastVerified) &&
        Array.isArray(existing.sources) &&
        (existing.sources as Array<{ sourceUrl?: string }>).some((s) => Boolean(s.sourceUrl));

      if (ruleFieldChanged && existing.status === 'verified' && !explicitlyVerifying) {
        changes.status = { before: 'verified', after: 'unverified' };
        existing.status = 'unverified';
      }

      if (existing.status === 'verified') {
        const hasSource =
          Array.isArray(existing.sources) &&
          (existing.sources as Array<{ sourceUrl?: string }>).some((s) => Boolean(s.sourceUrl));
        if (!hasSource || !existing.lastVerified) {
          throw AppError.badRequest(
            'A record cannot become verified without at least one sourceUrl and a lastVerified date.',
          );
        }
      }

      await existing.save();

      await writeAudit({
        actor: req.user!,
        action:
          existing.status === 'verified' && changes.status?.after === 'verified'
            ? 'verify'
            : ruleFieldChanged && changes.status?.after === 'unverified'
              ? 'edit_reset_unverified'
              : 'update',
        targetId: String(existing._id),
        targetLabel: existing.name,
        changes,
      });

      res.json({
        item: mapDocumentType(existing as DocumentTypeDoc, env.STALE_DAYS),
        resetToUnverified: Boolean(ruleFieldChanged && changes.status?.after === 'unverified'),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/document-types/:id/archive',
    requireCsrf,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const id = String(req.params.id);
        if (!mongoose.isValidObjectId(id)) {
          throw AppError.badRequest('Invalid documentType ID');
        }
        const existing = await DocumentTypeModel.findById(id);
        if (!existing) throw AppError.notFound('Document type not found');
        const nextArchived = !existing.archived;
        const prevArchived = existing.archived;
        existing.archived = nextArchived;
        await existing.save();

        await writeAudit({
          actor: req.user!,
          action: nextArchived ? 'archive' : 'restore',
          targetId: String(existing._id),
          targetLabel: existing.name,
          changes: { archived: { before: prevArchived, after: nextArchived } },
        });

        res.json({ item: mapDocumentType(existing as DocumentTypeDoc, env.STALE_DAYS) });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/audit-logs', async (_req, res, next) => {
    try {
      const logs = (await AuditLogModel.find()
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()) as unknown as AuditLogDoc[];
      res.json({ items: logs.map(mapAuditLog) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/reports', async (_req, res, next) => {
    try {
      const reports = (await OutdatedReportModel.find()
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()) as unknown as Array<{
        _id: unknown;
        documentTypeId: unknown;
        reason: string;
        status: string;
        createdAt?: Date;
      }>;
      const typeIds = Array.from(new Set(reports.map((r) => String(r.documentTypeId))));
      const types = (await DocumentTypeModel.find({ _id: { $in: typeIds } })
        .select('slug name')
        .lean()) as unknown as DocumentTypeDoc[];
      const typeMap = new Map(types.map((t) => [String(t._id), t]));

      res.json({
        items: reports.map((r) =>
          mapOutdatedReport(r, typeMap.get(String(r.documentTypeId)) ?? null),
        ),
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/reports/:id', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) throw AppError.badRequest('Invalid report ID');
      const parsed = outdatedReportStatusSchema.parse(req.body);
      const report = (await OutdatedReportModel.findByIdAndUpdate(
        id,
        { $set: { status: parsed.status } },
        { new: true },
      ).lean()) as unknown as {
        _id: unknown;
        documentTypeId: unknown;
        reason: string;
        status: string;
        createdAt?: Date;
      } | null;
      if (!report) throw AppError.notFound('Report not found');

      const docType = (await DocumentTypeModel.findById(report.documentTypeId)
        .select('slug name')
        .lean()) as unknown as DocumentTypeDoc | null;

      res.json({ item: mapOutdatedReport(report, docType) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
