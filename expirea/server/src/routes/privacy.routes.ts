import { Router } from 'express';
import { todayCalendarDate } from '@expirea/shared';
import { UserModel } from '../models/user.model.js';
import { UserDocumentModel } from '../models/userDocument.model.js';
import { RecordModel } from '../models/record.model.js';
import { ReminderModel } from '../models/reminder.model.js';
import { SessionModel } from '../models/session.model.js';
import { OutdatedReportModel } from '../models/outdatedReport.model.js';
import {
  clearSessionCookies,
  requireAuth,
  requireCsrf,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { mapUser } from '../utils/mappers.js';
import type { AppEnv } from '../config/env.js';

export function createPrivacyRouter(env: AppEnv) {
  const router = Router();
  router.use(requireAuth);

  router.get('/export', async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const [documents, records, reminders] = await Promise.all([
        UserDocumentModel.find({ userId: user._id }).sort({ expiryDate: 1 }).lean(),
        RecordModel.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
        ReminderModel.find({ userId: user._id }).sort({ triggerDate: 1 }).lean(),
      ]);

      const payload = {
        exportedAt: todayCalendarDate(),
        user: mapUser(user),
        trackedDocuments: documents.map((d) => ({
          id: String(d._id),
          documentTypeId: String(d.documentTypeId),
          nickname: d.nickname,
          issueDate: d.issueDate,
          expiryDate: d.expiryDate,
        })),
        records: records.map((r) => ({
          id: String(r._id),
          type: r.type,
          title: r.title,
          note: r.note,
          tags: r.tags,
          linkedDocumentTypeIds: (r.linkedDocumentTypeIds ?? []).map(String),
          comparisonSnapshot: r.comparisonSnapshot ?? null,
          createdAt: r.createdAt,
        })),
        reminders: reminders.map((rem) => ({
          id: String(rem._id),
          userDocumentId: String(rem.userDocumentId),
          offsetDays: rem.offsetDays,
          triggerDate: rem.triggerDate,
          expiryDate: rem.expiryDate,
          dismissed: rem.dismissed,
        })),
      };

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="expirea-my-data.json"');
      res.send(JSON.stringify(payload, null, 2));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/account', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const userId = req.user!._id;
      await Promise.all([
        UserDocumentModel.deleteMany({ userId }),
        RecordModel.deleteMany({ userId }),
        ReminderModel.deleteMany({ userId }),
        SessionModel.deleteMany({ userId }),
        OutdatedReportModel.updateMany(
          { reportedByUserId: userId },
          { $set: { reportedByUserId: null } },
        ),
        UserModel.deleteOne({ _id: userId }),
      ]);

      clearSessionCookies(res, env);
      res.json({
        ok: true,
        message: 'Your account and all personal records have been permanently deleted.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
