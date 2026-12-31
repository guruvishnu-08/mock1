import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { APP_NAME, isValidCalendarDate } from '@expirea/shared';
import { createApp } from '../app.js';

describe('GET /api/health', () => {
  it('returns status ok, service name, and a YYYY-MM-DD date', async () => {
    const app = createApp();
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe(APP_NAME);
    expect(isValidCalendarDate(response.body.date)).toBe(true);
  });
});
