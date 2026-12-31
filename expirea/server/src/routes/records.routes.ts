import { Router } from 'express';
import mongoose from 'mongoose';
import {
  recordInputSchema,
  recordPatchSchema,
  recordQuerySchema,
  toCsv,
} from '@expirea/shared';
import { RecordModel, type RecordDoc } from '../models/record.model.js';
import { DocumentTypeModel } from '../models/documentType.model.js';
import { requireAuth, requireCsrf, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { mapRecord } from '../utils/mappers.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createRecordsRouter() {
  const router = Router();
  router.use(requireAuth);

  async function buildNameMap(records: RecordDoc[]) {
    const ids = Array.from(
      new Set(
        records.flatMap((r) => (r.linkedDocumentTypeIds ?? []).map((id) => String(id))),
      ),
    ).filter((id) => mongoose.isValidObjectId(id));
    if (ids.length === 0) return new Map<string, string>();
    const types = await DocumentTypeModel.find({ _id: { $in: ids } }).select('name').lean();
    return new Map(types.map((t) => [String(t._id), String(t.name)]));
  }

  router.get('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const query = recordQuerySchema.parse(req.query);
      const filter: Record<string, unknown> = { userId: req.user!._id };

      if (query.type) filter.type = query.type;
      if (query.tag) filter.tags = query.tag.toLowerCase();
      if (query.search) {
        const regex = new RegExp(escapeRegex(query.search), 'i');
        filter.$or = [{ title: regex }, { note: regex }, { tags: regex }];
      }

      const docs = (await RecordModel.find(filter)
        .sort({ createdAt: -1 })
        .lean()) as unknown as RecordDoc[];
      const nameMap = await buildNameMap(docs);

      res.json({
        items: docs.map((doc) => mapRecord(doc, nameMap)),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/export.csv', async (req: AuthenticatedRequest, res, next) => {
    try {
      const docs = (await RecordModel.find({ userId: req.user!._id })
        .sort({ createdAt: -1 })
        .lean()) as unknown as RecordDoc[];
      const nameMap = await buildNameMap(docs);

      const headers = [
        'ID',
        'Type',
        'Title',
        'Note',
        'Tags',
        'Linked Documents',
        'Has Snapshot',
        'Snapshot Captured At',
        'Created At',
      ];
      const rows = docs.map((doc) => {
        const dto = mapRecord(doc, nameMap);
        return [
          dto.id,
          dto.type,
          dto.title,
          dto.note,
          dto.tags.join('; '),
          dto.linkedDocumentTypeNames.join('; '),
          dto.comparisonSnapshot ? 'yes' : 'no',
          dto.comparisonSnapshot?.capturedAt ?? '',
          dto.createdAt,
        ];
      });

      const csv = toCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="expirea-records.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = recordInputSchema.parse(req.body);
      const validIds = parsed.linkedDocumentTypeIds
        .filter((id) => mongoose.isValidObjectId(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      const created = await RecordModel.create({
        userId: req.user!._id,
        type: parsed.type,
        title: parsed.title,
        note: parsed.note,
        tags: parsed.tags,
        linkedDocumentTypeIds: validIds,
        comparisonSnapshot: parsed.comparisonSnapshot,
      });

      const nameMap = await buildNameMap([created as RecordDoc]);
      res.status(201).json({ item: mapRecord(created as RecordDoc, nameMap) });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest('Invalid record ID');
      }
      const existing = await RecordModel.findOne({ _id: id, userId: req.user!._id });
      if (!existing) {
        throw AppError.notFound('Record not found');
      }

      const parsed = recordPatchSchema.parse(req.body);
      if (parsed.type !== undefined) existing.type = parsed.type;
      if (parsed.title !== undefined) existing.title = parsed.title;
      if (parsed.note !== undefined) existing.note = parsed.note;
      if (parsed.tags !== undefined) existing.tags = parsed.tags;
      if (parsed.linkedDocumentTypeIds !== undefined) {
        existing.linkedDocumentTypeIds = parsed.linkedDocumentTypeIds
          .filter((docId) => mongoose.isValidObjectId(docId))
          .map((docId) => new mongoose.Types.ObjectId(docId));
      }
      // Note: comparisonSnapshot is intentionally immutable and cannot be modified via PATCH.
      await existing.save();

      const nameMap = await buildNameMap([existing as RecordDoc]);
      res.json({ item: mapRecord(existing as RecordDoc, nameMap) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest('Invalid record ID');
      }
      const deleted = await RecordModel.findOneAndDelete({ _id: id, userId: req.user!._id });
      if (!deleted) {
        throw AppError.notFound('Record not found');
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
