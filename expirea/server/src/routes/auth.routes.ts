import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { loginSchema, registerSchema, reminderSettingsSchema } from '@expirea/shared';
import { UserModel, type UserDoc } from '../models/user.model.js';
import { SessionModel } from '../models/session.model.js';
import {
  CSRF_COOKIE_NAME,
  clearSessionCookies,
  requireAuth,
  requireCsrf,
  setSessionCookies,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { generateOpaqueToken, hashPassword, sha256, verifyPassword } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';
import { mapUser } from '../utils/mappers.js';
import type { AppEnv } from '../config/env.js';

export function createAuthRouter(env: AppEnv) {
  const router = Router();

  const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 200 : 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many authentication attempts. Please try again later.',
      },
    },
  });

  async function createSessionForUser(userId: unknown) {
    const token = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
    await SessionModel.create({
      userId,
      tokenHash: sha256(token),
      expiresAt,
    });
    return token;
  }

  router.get('/csrf', (req, res) => {
    const existing = req.cookies?.[CSRF_COOKIE_NAME];
    const token = typeof existing === 'string' && existing ? existing : generateOpaqueToken(24);
    res.cookie(CSRF_COOKIE_NAME, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: env.COOKIE_SECURE,
      path: '/',
      maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
    });
    res.json({ csrfToken: token });
  });

  router.post('/register', authRateLimit, async (req, res, next) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const existing = await UserModel.findOne({ email: parsed.email }).lean();
      if (existing) {
        throw AppError.conflict('An account with that email already exists');
      }

      const passwordHash = await hashPassword(parsed.password);
      const user = await UserModel.create({
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        role: 'user',
      });

      const token = await createSessionForUser(user._id);
      const csrfToken = setSessionCookies(res, token, env);
      res.status(201).json({
        user: mapUser(user as UserDoc),
        csrfToken,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', authRateLimit, async (req, res, next) => {
    try {
      const parsed = loginSchema.parse(req.body);
      const user = await UserModel.findOne({ email: parsed.email }).select('+passwordHash');
      if (!user) {
        throw AppError.unauthorized('Invalid email or password');
      }

      const ok = await verifyPassword(parsed.password, user.passwordHash);
      if (!ok) {
        throw AppError.unauthorized('Invalid email or password');
      }

      const token = await createSessionForUser(user._id);
      const csrfToken = setSessionCookies(res, token, env);
      res.json({
        user: mapUser(user as UserDoc),
        csrfToken,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.sessionId) {
        await SessionModel.deleteOne({ _id: req.sessionId });
      }
      clearSessionCookies(res, env);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.json({ user: null });
      return;
    }
    res.json({ user: mapUser(req.user) });
  });

  router.patch('/preferences', requireAuth, requireCsrf, async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = reminderSettingsSchema.parse(req.body);
      const user = await UserModel.findByIdAndUpdate(
        req.user!._id,
        {
          $set: {
            reminderOffsets: parsed.reminderOffsets,
            thresholds: parsed.thresholds,
          },
        },
        { new: true, runValidators: true },
      );
      if (!user) throw AppError.notFound('User not found');
      res.json({ user: mapUser(user as UserDoc) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
