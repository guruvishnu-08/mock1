import { Router } from 'express';
import mongoose from 'mongoose';
import {
  DEFAULT_REMINDER_OFFSETS,
  DEFAULT_STATUS_THRESHOLDS,
  REMINDER_DISCLAIMER,
  generateIcsCalendar,
  reminderSettingsSchema,
  todayCalendarDate,
  type CalendarDate,
} from '@expirea/shared';
import { ReminderModel, type ReminderDoc } from '../models/reminder.model.js';
import { UserDocumentModel, type UserDocumentDoc } from '../models/userDocument.model.js';
import { DocumentTypeModel, type DocumentTypeDoc } from '../models/documentType.model.js';
import { UserModel } from '../models/user.model.js';
import { requireAuth, requireCsrf, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { mapReminder } from '../utils/mappers.js';
import { syncRemindersForUserDocument } from './userDocuments.routes.js';

export function createRemindersRouter() {
  const router = Router();
  router.use(requireAuth);

  async function ensureAllRemindersSynced(userId: mongoose.Types.ObjectId, offsets: number[]) {
    const docs = (await UserDocumentModel.find({ userId }).lean()) as unknown as UserDocumentDoc[];
    for (const doc of docs) {
      await syncRemindersForUserDocument({
        userId,
        userDocumentId: doc._id,
        expiryDate: doc.expiryDate as CalendarDate,
        offsets,
      });
    }
  }

  router.get('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const offsets =
        Array.isArray(user.reminderOffsets) && user.reminderOffsets.length > 0
          ? user.reminderOffsets
          : [...DEFAULT_REMINDER_OFFSETS];

      await ensureAllRemindersSynced(user._id, offsets);

      const reminders = (await ReminderModel.find({ userId: user._id })
        .sort({ triggerDate: 1 })
        .lean()) as unknown as ReminderDoc[];

      const userDocs = (await UserDocumentModel.find({ userId: user._id }).lean()) as unknown as UserDocumentDoc[];
      const userDocMap = new Map(userDocs.map((d) => [String(d._id), d]));

      const typeIds = Array.from(new Set(userDocs.map((d) => String(d.documentTypeId))));
      const types = (await DocumentTypeModel.find({ _id: { $in: typeIds } })
        .select('name slug')
        .lean()) as unknown as DocumentTypeDoc[];
      const typeMap = new Map(types.map((t) => [String(t._id), t]));

      const today = todayCalendarDate();
      const thresholds = user.thresholds ?? DEFAULT_STATUS_THRESHOLDS;

      const items = reminders.map((r) => {
        const uDoc = userDocMap.get(String(r.userDocumentId)) ?? null;
        const dType = uDoc ? (typeMap.get(String(uDoc.documentTypeId)) ?? null) : null;
        return mapReminder(r, uDoc, dType, thresholds, today);
      });

      res.json({
        items,
        reminderOffsets: offsets,
        disclaimer: REMINDER_DISCLAIMER,
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/settings', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const parsed = reminderSettingsSchema.parse(req.body);
      await UserModel.updateOne(
        { _id: user._id },
        {
          $set: {
            reminderOffsets: parsed.reminderOffsets,
            thresholds: parsed.thresholds,
          },
        },
      );

      // Clean obsolete offsets before syncing new ones
      await ReminderModel.deleteMany({
        userId: user._id,
        offsetDays: { $nin: parsed.reminderOffsets },
      });
      await ensureAllRemindersSynced(user._id, parsed.reminderOffsets);

      res.json({
        reminderOffsets: parsed.reminderOffsets,
        thresholds: parsed.thresholds,
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/dismiss', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) throw AppError.badRequest('Invalid reminder ID');
      const updated = await ReminderModel.findOneAndUpdate(
        { _id: id, userId: req.user!._id },
        { $set: { dismissed: true } },
        { new: true },
      );
      if (!updated) throw AppError.notFound('Reminder not found');
      res.json({ ok: true, id, dismissed: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/calendar.ics', async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const offsets =
        Array.isArray(user.reminderOffsets) && user.reminderOffsets.length > 0
          ? user.reminderOffsets
          : [...DEFAULT_REMINDER_OFFSETS];

      await ensureAllRemindersSynced(user._id, offsets);

      const reminders = (await ReminderModel.find({
        userId: user._id,
        dismissed: false,
      })
        .sort({ triggerDate: 1 })
        .lean()) as unknown as ReminderDoc[];

      const userDocs = (await UserDocumentModel.find({ userId: user._id }).lean()) as unknown as UserDocumentDoc[];
      const userDocMap = new Map(userDocs.map((d) => [String(d._id), d]));

      const events = reminders.map((r) => {
        const uDoc = userDocMap.get(String(r.userDocumentId));
        const label = uDoc?.nickname ?? 'Tracked document';
        return {
          uid: `expirea-${String(r._id)}@expirea.local`,
          summary: `Expirea: ${label} (${r.offsetDays}d reminder)`,
          description: `${label} target date: ${r.expiryDate}. ${REMINDER_DISCLAIMER}`,
          date: r.triggerDate as CalendarDate,
        };
      });

      for (const doc of userDocs) {
        events.push({
          uid: `expirea-expiry-${String(doc._id)}-${doc.expiryDate}@expirea.local`,
          summary: `Expirea: ${doc.nickname} expiry date`,
          description: `Recorded expiry date for ${doc.nickname}. ${REMINDER_DISCLAIMER}`,
          date: doc.expiryDate as CalendarDate,
        });
      }

      const ics = generateIcsCalendar(events);
      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="expirea-reminders.ics"');
      res.send(ics);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
