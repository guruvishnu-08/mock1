import { Router } from 'express';
import { APP_NAME, todayCalendarDate, type HealthResponse } from '@expirea/shared';
import { getDatabaseStatus } from '../db/connect.js';

export function createHealthRouter() {
  const router = Router();

  router.get('/', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: APP_NAME,
      date: todayCalendarDate(),
      db: getDatabaseStatus(),
    };
    res.json(payload);
  });

  return router;
}
