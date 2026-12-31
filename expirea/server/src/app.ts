import express from 'express';
import cors from 'cors';
import { APP_NAME, todayCalendarDate, type HealthResponse } from '@expirea/shared';

export interface CreateAppOptions {
  clientOrigin?: string;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();

  app.use(
    cors({
      origin: options.clientOrigin ?? 'http://localhost:5173',
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: APP_NAME,
      date: todayCalendarDate(),
    };
    res.json(payload);
  });

  return app;
}
