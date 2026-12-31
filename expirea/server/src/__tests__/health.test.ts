import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { APP_NAME, isValidCalendarDate } from '@expirea/shared';
import { createApp } from '../app.js';

describe('Express core middleware & health', () => {
  it('GET /api/health returns status ok, service name, date, and security headers', async () => {
    const app = createApp();
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe(APP_NAME);
    expect(isValidCalendarDate(response.body.date)).toBe(true);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('returns consistent JSON error format for 404 routes', async () => {
    const app = createApp();
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  it('returns consistent JSON error format for malformed JSON body', async () => {
    const app = createApp();
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"bad json');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('denies disallowed CORS origins', async () => {
    const app = createApp({ clientOrigin: 'http://localhost:5173' });
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CORS_DENIED');
  });
});
