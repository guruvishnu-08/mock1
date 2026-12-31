import { Router } from 'express';
import mongoose from 'mongoose';
import {
  DEFAULT_REMINDER_OFFSETS,
  DEFAULT_STATUS_THRESHOLDS,
  addCalendarDays,
  compareCalendarDates,
  userDocumentInputSchema,
  userDocumentPatchSchema,
  type CalendarDate,
} from '@expirea/shared';
import { UserDocumentModel, type UserDocumentDoc } from '../models/userDocument.model.js';
import { DocumentTypeModel, type DocumentTypeDoc } from '../models/documentType.model.js';
import { ReminderModel } from '../models/reminder.model.js';
import { requireAuth, requireCsrf, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { mapUserDocument } from '../utils/mappers.js';

export async function syncRemindersForUserDocument(params: {
  userId: mongoose.Types.ObjectId;
  userDocumentId: mongoose.Types.ObjectId;
  expiryDate: CalendarDate;
  offsets: number[];
}) {
  // Remove reminders tied to old expiry dates for this document
  await ReminderModel.deleteMany({
    userId: params.userId,
    userDocumentId: params.userDocumentId,
    expiryDate: { $ne: params.expiryDate },
  });

  for (const offsetDays of params.offsets) {
    const triggerDate = addCalendarDays(params.expiryDate, -offsetDays);
    await ReminderModel.updateOne(
      {
        userId: params.userId,
        userDocumentId: params.userDocumentId,
        offsetDays,
        expiryDate: params.expiryDate,
      },
      {
        $setOnInsert: {
          userId: params.userId,
          userDocumentId: params.userDocumentId,
          offsetDays,
          expiryDate: params.expiryDate,
          triggerDate,
          dismissed: false,
        },
      },
      { upsert: true },
    );
  }
}

export function createUserDocumentsRouter() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const docs = (await UserDocumentModel.find({ userId: user._id })
        .sort({ expiryDate: 1 })
        .lean()) as unknown as UserDocumentDoc[];

      const typeIds = Array.from(new Set(docs.map((d) => String(d.documentTypeId))));
      const types = (await DocumentTypeModel.find({ _id: { $in: typeIds } })
        .select('slug name category status lastVerified')
        .lean()) as unknown as DocumentTypeDoc[];
      const typeMap = new Map(types.map((t) => [String(t._id), t]));

      const thresholds = {
        urgentMaxDays: user.thresholds?.urgentMaxDays ?? DEFAULT_STATUS_THRESHOLDS.urgentMaxDays,
        upcomingMaxDays:
          user.thresholds?.upcomingMaxDays ?? DEFAULT_STATUS_THRESHOLDS.upcomingMaxDays,
      };

      const items = docs.map((doc) =>
        mapUserDocument(doc, typeMap.get(String(doc.documentTypeId)) ?? null, thresholds),
      );

      res.json({ items });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest('Invalid document ID');
      }
      const user = req.user!;
      const doc = (await UserDocumentModel.findOne({
        _id: id,
        userId: user._id,
      }).lean()) as unknown as UserDocumentDoc | null;
      if (!doc) {
        throw AppError.notFound('Tracked document not found');
      }
      const docType = (await DocumentTypeModel.findById(doc.documentTypeId)
        .select('slug name category status lastVerified')
        .lean()) as unknown as DocumentTypeDoc | null;

      res.json({
        item: mapUserDocument(doc, docType, user.thresholds ?? DEFAULT_STATUS_THRESHOLDS),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const parsed = userDocumentInputSchema.parse(req.body);
      if (!mongoose.isValidObjectId(parsed.documentTypeId)) {
        throw AppError.badRequest('Invalid documentTypeId');
      }
      const docType = (await DocumentTypeModel.findById(parsed.documentTypeId)
        .select('slug name category status lastVerified archived')
        .lean()) as unknown as DocumentTypeDoc | null;
      if (!docType || docType.archived) {
        throw AppError.notFound('Selected document type not found');
      }

      const created = await UserDocumentModel.create({
        userId: user._id,
        documentTypeId: docType._id,
        nickname: parsed.nickname,
        issueDate: parsed.issueDate,
        expiryDate: parsed.expiryDate,
      });

      const offsets =
        Array.isArray(user.reminderOffsets) && user.reminderOffsets.length > 0
          ? user.reminderOffsets
          : [...DEFAULT_REMINDER_OFFSETS];

      await syncRemindersForUserDocument({
        userId: user._id,
        userDocumentId: created._id,
        expiryDate: parsed.expiryDate,
        offsets,
      });

      res.status(201).json({
        item: mapUserDocument(
          created as UserDocumentDoc,
          docType,
          user.thresholds ?? DEFAULT_STATUS_THRESHOLDS,
        ),
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest('Invalid document ID');
      }
      const user = req.user!;
      const existing = await UserDocumentModel.findOne({ _id: id, userId: user._id });
      if (!existing) {
        throw AppError.notFound('Tracked document not found');
      }

      const parsed = userDocumentPatchSchema.parse(req.body);
      const nextIssue = (parsed.issueDate ?? existing.issueDate) as CalendarDate;
      const nextExpiry = (parsed.expiryDate ?? existing.expiryDate) as CalendarDate;

      if (compareCalendarDates(nextExpiry, nextIssue) <= 0) {
        throw AppError.badRequest('Expiry date must be after the issue date', [
          { path: 'expiryDate', message: 'Expiry date must be after the issue date' },
        ]);
      }

      let docTypeId = existing.documentTypeId;
      if (parsed.documentTypeId) {
        if (!mongoose.isValidObjectId(parsed.documentTypeId)) {
          throw AppError.badRequest('Invalid documentTypeId');
        }
        const dt = await DocumentTypeModel.findById(parsed.documentTypeId).select('_id archived');
        if (!dt || dt.archived) throw AppError.notFound('Selected document type not found');
        docTypeId = dt._id;
      }

      existing.documentTypeId = docTypeId;
      if (parsed.nickname !== undefined) existing.nickname = parsed.nickname;
      existing.issueDate = nextIssue;
      existing.expiryDate = nextExpiry;
      await existing.save();

      const offsets =
        Array.isArray(user.reminderOffsets) && user.reminderOffsets.length > 0
          ? user.reminderOffsets
          : [...DEFAULT_REMINDER_OFFSETS];

      await syncRemindersForUserDocument({
        userId: user._id,
        userDocumentId: existing._id,
        expiryDate: nextExpiry,
        offsets,
      });

      const docType = (await DocumentTypeModel.findById(existing.documentTypeId)
        .select('slug name category status lastVerified')
        .lean()) as unknown as DocumentTypeDoc | null;

      res.json({
        item: mapUserDocument(
          existing as UserDocumentDoc,
          docType,
          user.thresholds ?? DEFAULT_STATUS_THRESHOLDS,
        ),
      });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest('Invalid document ID');
      }
      const user = req.user!;
      const deleted = await UserDocumentModel.findOneAndDelete({ _id: id, userId: user._id });
      if (!deleted) {
        throw AppError.notFound('Tracked document not found');
      }
      await ReminderModel.deleteMany({ userId: user._id, userDocumentId: deleted._id });
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
