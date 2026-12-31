import { Router } from 'express';
import {
  documentTypeQuerySchema,
  outdatedReportInputSchema,
  slugParamSchema,
} from '@expirea/shared';
import { DocumentTypeModel, type DocumentTypeDoc } from '../models/documentType.model.js';
import { OutdatedReportModel } from '../models/outdatedReport.model.js';
import { requireCsrf, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { mapDocumentType } from '../utils/mappers.js';
import type { AppEnv } from '../config/env.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createDocumentTypesRouter(env: AppEnv) {
  const router = Router();

  router.get('/facets', async (_req, res, next) => {
    try {
      const [categories, regions] = await Promise.all([
        DocumentTypeModel.distinct('category', { archived: false }),
        DocumentTypeModel.distinct('region', { archived: false }),
      ]);
      res.json({
        categories: (categories as string[]).sort((a, b) => a.localeCompare(b)),
        regions: (regions as string[]).sort((a, b) => a.localeCompare(b)),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req, res, next) => {
    try {
      const query = documentTypeQuerySchema.parse(req.query);
      const filter: Record<string, unknown> = { archived: false };

      if (query.category) {
        filter.category = query.category;
      }
      if (query.region) {
        filter.region = query.region;
      }
      if (query.status) {
        filter.status = query.status;
      }
      if (query.search) {
        const regex = new RegExp(escapeRegex(query.search), 'i');
        filter.$or = [
          { name: regex },
          { category: regex },
          { region: regex },
          { authority: regex },
          { summary: regex },
        ];
      }

      const sortDirection = query.order === 'desc' ? -1 : 1;
      let sortSpec: Record<string, 1 | -1>;
      switch (query.sort) {
        case 'category':
          sortSpec = { category: sortDirection, name: 1 };
          break;
        case 'lastVerified':
          sortSpec = { lastVerified: sortDirection, name: 1 };
          break;
        case 'recent':
          sortSpec = { updatedAt: sortDirection };
          break;
        case 'name':
        default:
          sortSpec = { name: sortDirection };
          break;
      }

      const skip = (query.page - 1) * query.limit;
      const [docs, total] = await Promise.all([
        DocumentTypeModel.find(filter).sort(sortSpec).skip(skip).limit(query.limit).lean(),
        DocumentTypeModel.countDocuments(filter),
      ]);

      res.json({
        items: (docs as unknown as DocumentTypeDoc[]).map((doc) =>
          mapDocumentType(doc, env.STALE_DAYS),
        ),
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:slug', async (req, res, next) => {
    try {
      const { slug } = slugParamSchema.parse(req.params);
      const doc = await DocumentTypeModel.findOne({ slug, archived: false }).lean();
      if (!doc) {
        throw AppError.notFound('Document guidance not found');
      }
      res.json({ item: mapDocumentType(doc as unknown as DocumentTypeDoc, env.STALE_DAYS) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:slug/report-outdated', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const { slug } = slugParamSchema.parse(req.params);
      const parsed = outdatedReportInputSchema.parse(req.body);
      const doc = await DocumentTypeModel.findOne({ slug, archived: false }).lean();
      if (!doc) {
        throw AppError.notFound('Document guidance not found');
      }

      const report = await OutdatedReportModel.create({
        documentTypeId: (doc as unknown as DocumentTypeDoc)._id,
        reportedByUserId: req.user?._id ?? null,
        reason: parsed.reason,
        status: 'open',
      });

      res.status(201).json({
        id: String(report._id),
        status: report.status,
        message: 'Thank you. Your outdated-information report has been added to the review queue.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
