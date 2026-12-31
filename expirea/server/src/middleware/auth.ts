import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { UserModel, type UserDoc } from '../models/user.model.js';
import { SessionModel } from '../models/session.model.js';
import { generateOpaqueToken, safeEqual, sha256 } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';
import type { AppEnv } from '../config/env.js';

export const SESSION_COOKIE_NAME = 'expirea_session';
export const CSRF_COOKIE_NAME = 'expirea_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export interface AuthenticatedRequest extends Request {
  user?: UserDoc;
  sessionId?: string;
}

export function setSessionCookies(
  res: Response,
  sessionToken: string,
  env: AppEnv,
): string {
  const maxAgeMs = env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
  const csrfToken = generateOpaqueToken(24);

  res.cookie(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: maxAgeMs,
  });

  // Readable by our own same-origin SPA so it can mirror it into the X-CSRF-Token header.
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: maxAgeMs,
  });

  return csrfToken;
}

export function clearSessionCookies(res: Response, env: AppEnv): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
  });
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
  });
}

export const loadSession: RequestHandler = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (!rawToken || typeof rawToken !== 'string') {
      next();
      return;
    }

    const tokenHash = sha256(rawToken);
    const session = (await SessionModel.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).lean()) as { _id: unknown; userId: unknown } | null;

    if (!session) {
      next();
      return;
    }

    const user = await UserModel.findById(session.userId);
    if (!user) {
      await SessionModel.deleteOne({ _id: session._id });
      next();
      return;
    }

    req.user = user as UserDoc;
    req.sessionId = String(session._id);
    next();
  } catch (err) {
    next(err);
  }
};

export const requireAuth: RequestHandler = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    next(AppError.unauthorized());
    return;
  }
  next();
};

export const requireAdmin: RequestHandler = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    next(AppError.unauthorized());
    return;
  }
  if (req.user.role !== 'admin') {
    next(AppError.forbidden('Admin access required'));
    return;
  }
  next();
};

/**
 * Double-submit CSRF protection for state-changing requests authenticated by cookies.
 */
export const requireCsrf: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.header(CSRF_HEADER_NAME);

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !cookieToken ||
    !headerToken ||
    !safeEqual(cookieToken, headerToken)
  ) {
    next(new AppError(403, 'CSRF_INVALID', 'Invalid or missing CSRF token'));
    return;
  }

  next();
};
