import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { loadEnv, type AppEnv } from './config/env.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { loadSession } from './middleware/auth.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createDocumentTypesRouter } from './routes/documentTypes.routes.js';
import { createUserDocumentsRouter } from './routes/userDocuments.routes.js';
import { createRecordsRouter } from './routes/records.routes.js';
import { createRemindersRouter } from './routes/reminders.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createPrivacyRouter } from './routes/privacy.routes.js';

export interface CreateAppOptions {
  env?: AppEnv;
  clientOrigin?: string;
}

export function createApp(options: CreateAppOptions = {}) {
  const env = options.env ?? loadEnv();
  const allowedOrigins = options.clientOrigin ? [options.clientOrigin] : env.CLIENT_ORIGINS;
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS_ORIGIN_DENIED'));
      },
      credentials: true,
    }),
  );

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: env.NODE_ENV === 'test' ? 1000 : 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(requestLogger);
  app.use(loadSession);

  app.use('/api/health', createHealthRouter());
  app.use('/api/auth', createAuthRouter(env));
  app.use('/api/document-types', createDocumentTypesRouter(env));
  app.use('/api/documents', createUserDocumentsRouter());
  app.use('/api/records', createRecordsRouter());
  app.use('/api/reminders', createRemindersRouter());
  app.use('/api/admin', createAdminRouter(env));
  app.use('/api/privacy', createPrivacyRouter(env));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
