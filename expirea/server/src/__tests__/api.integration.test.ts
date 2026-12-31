import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { addCalendarDays, todayCalendarDate } from '@expirea/shared';
import { createApp } from '../app.js';
import { loadEnv } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { runSeed } from '../db/seed.js';
import { DocumentTypeModel } from '../models/documentType.model.js';
import { UserModel } from '../models/user.model.js';
import { UserDocumentModel } from '../models/userDocument.model.js';
import { RecordModel } from '../models/record.model.js';
import { ReminderModel } from '../models/reminder.model.js';
import { SessionModel } from '../models/session.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { OutdatedReportModel } from '../models/outdatedReport.model.js';

let mongod: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
  const env = loadEnv({
    NODE_ENV: 'test',
    CLIENT_ORIGIN: 'http://localhost:5173',
    STALE_DAYS: '180',
  });
  app = createApp({ env });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([
    DocumentTypeModel.deleteMany({}),
    UserModel.deleteMany({}),
    UserDocumentModel.deleteMany({}),
    RecordModel.deleteMany({}),
    ReminderModel.deleteMany({}),
    SessionModel.deleteMany({}),
    AuditLogModel.deleteMany({}),
    OutdatedReportModel.deleteMany({}),
  ]);
  await runSeed({ adminEmail: 'admin@expirea.local', adminPassword: 'AdminPassword123!' });
});

async function registerAgent(name: string, email: string, password = 'Password123!') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password });
  expect(res.status).toBe(201);
  return { agent, user: res.body.user, csrfToken: res.body.csrfToken as string };
}

async function loginAgent(email: string, password: string) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return { agent, user: res.body.user, csrfToken: res.body.csrfToken as string };
}

describe('Expirea API integration suite', () => {
  it('supports document-types filtering, search, pagination, bad input, and 404', async () => {
    const all = await request(app).get('/api/document-types');
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(6);

    const transport = await request(app).get('/api/document-types?category=Transport&limit=10');
    expect(transport.status).toBe(200);
    expect(transport.body.items.length).toBe(3);

    const search = await request(app).get('/api/document-types?search=passport');
    expect(search.status).toBe(200);
    expect(search.body.items.length).toBe(1);
    expect(search.body.items[0].slug).toBe('passport');

    const bad = await request(app).get('/api/document-types?limit=999');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');

    const missing = await request(app).get('/api/document-types/non-existent-doc');
    expect(missing.status).toBe(404);
  });

  it('enforces CSRF, ownership isolation, reminders deduplication, and ICS export', async () => {
    const alice = await registerAgent('Alice', 'alice@test.local');
    const bob = await registerAgent('Bob', 'bob@test.local');

    const typesRes = await request(app).get('/api/document-types');
    const passport = typesRes.body.items.find((d: { slug: string }) => d.slug === 'passport');

    const today = todayCalendarDate();
    const issueDate = addCalendarDays(today, -100);
    const expiryDate = addCalendarDays(today, 20);

    // Missing CSRF header is rejected
    const noCsrf = await alice.agent.post('/api/documents').send({
      documentTypeId: passport.id,
      nickname: 'Alice Passport',
      issueDate,
      expiryDate,
    });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_INVALID');

    // Valid creation succeeds
    const created = await alice.agent
      .post('/api/documents')
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        documentTypeId: passport.id,
        nickname: 'Alice Passport',
        issueDate,
        expiryDate,
      });
    expect(created.status).toBe(201);
    const docId = created.body.item.id as string;
    expect(created.body.item.status).toBe('urgent');

    // Bob cannot read, edit, or delete Alice's tracked document
    const bobList = await bob.agent.get('/api/documents');
    expect(bobList.status).toBe(200);
    expect(bobList.body.items).toEqual([]);

    const bobRead = await bob.agent.get(`/api/documents/${docId}`);
    expect(bobRead.status).toBe(404);

    const bobDelete = await bob.agent
      .delete(`/api/documents/${docId}`)
      .set('X-CSRF-Token', bob.csrfToken);
    expect(bobDelete.status).toBe(404);

    // Reminders are not duplicated on repeated GETs
    const rem1 = await alice.agent.get('/api/reminders');
    const rem2 = await alice.agent.get('/api/reminders');
    expect(rem1.status).toBe(200);
    expect(rem1.body.items.length).toBe(3); // 90, 30, 7
    expect(rem2.body.items.length).toBe(3);

    // ICS export contains VALUE=DATE events
    const ics = await alice.agent.get('/api/reminders/calendar.ics');
    expect(ics.status).toBe(200);
    expect(ics.headers['content-type']).toContain('text/calendar');
    expect(ics.text).toContain('BEGIN:VCALENDAR');
    expect(ics.text).toContain('DTSTART;VALUE=DATE:');
  });

  it('keeps saved record snapshots immutable and escapes CSV formulas', async () => {
    const user = await registerAgent('Carol', 'carol@test.local');
    const admin = await loginAgent('admin@expirea.local', 'AdminPassword123!');

    const listRes = await request(app).get('/api/document-types');
    const docA = listRes.body.items[0];
    const docB = listRes.body.items[1];

    const recordRes = await user.agent
      .post('/api/records')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        type: 'decision',
        title: '=SUM(1,2) renewal note',
        note: 'Comparing rules before renewing',
        tags: ['renewal'],
        linkedDocumentTypeIds: [docA.id, docB.id],
        comparisonSnapshot: {
          capturedAt: '2026-01-15',
          items: [
            {
              documentTypeId: docA.id,
              slug: docA.slug,
              name: docA.name,
              category: docA.category,
              region: docA.region,
              authority: docA.authority,
              validityRule: docA.validityRule,
              renewalWindow: docA.renewalWindow,
              feeText: 'Not yet verified',
              requiredItems: docA.requiredItems,
              status: 'unverified',
              lastVerified: null,
              sources: [],
            },
            {
              documentTypeId: docB.id,
              slug: docB.slug,
              name: docB.name,
              category: docB.category,
              region: docB.region,
              authority: docB.authority,
              validityRule: docB.validityRule,
              renewalWindow: docB.renewalWindow,
              feeText: 'Not yet verified',
              requiredItems: docB.requiredItems,
              status: 'unverified',
              lastVerified: null,
              sources: [],
            },
          ],
        },
      });
    expect(recordRes.status).toBe(201);
    const originalRule = docA.validityRule;

    // Admin edits the guidance document
    const editRes = await admin.agent
      .patch(`/api/admin/document-types/${docA.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ validityRule: 'Updated official rule text' });
    expect(editRes.status).toBe(200);

    // Record snapshot stays unchanged
    const fetched = await user.agent.get('/api/records');
    expect(fetched.body.items[0].comparisonSnapshot.items[0].validityRule).toBe(originalRule);

    // CSV escapes formula injection
    const csvRes = await user.agent.get('/api/records/export.csv');
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain("'=SUM(1,2) renewal note");
  });

  it('blocks normal users from admin endpoints, resets verified on rule edit, and flags stale docs', async () => {
    const user = await registerAgent('Dave', 'dave@test.local');
    const admin = await loginAgent('admin@expirea.local', 'AdminPassword123!');

    const userAdminTry = await user.agent.get('/api/admin/document-types');
    expect(userAdminTry.status).toBe(403);
    const userQueueTry = await user.agent.get('/api/admin/review-queue');
    expect(userQueueTry.status).toBe(403);
    const userCreateTry = await user.agent
      .post('/api/admin/document-types')
      .set('X-CSRF-Token', user.csrfToken)
      .send({});
    expect(userCreateTry.status).toBe(403);

    const listRes = await request(app).get('/api/document-types');
    const passport = listRes.body.items.find((d: { slug: string }) => d.slug === 'passport');

    // Verify passport with stale date (>180 days ago)
    const staleDate = addCalendarDays(todayCalendarDate(), -220);
    const verifyRes = await admin.agent
      .patch(`/api/admin/document-types/${passport.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        status: 'verified',
        lastVerified: staleDate,
        sources: [{ sourceName: 'Official Portal', sourceUrl: 'https://example.gov/passport' }],
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.item.status).toBe('verified');
    expect(verifyRes.body.item.isStale).toBe(true);

    // Stale record appears in admin review queue
    const queue = await admin.agent.get('/api/admin/review-queue');
    expect(queue.status).toBe(200);
    expect(queue.body.items.some((d: { id: string }) => d.id === passport.id)).toBe(true);

    // Editing a rule resets verified back to unverified
    const ruleEdit = await admin.agent
      .patch(`/api/admin/document-types/${passport.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ renewalWindow: 'New updated window text' });
    expect(ruleEdit.status).toBe(200);
    expect(ruleEdit.body.item.status).toBe('unverified');
    expect(ruleEdit.body.resetToUnverified).toBe(true);

    // Audit log recorded the actions
    const logs = await admin.agent.get('/api/admin/audit-logs');
    expect(logs.status).toBe(200);
    expect(logs.body.items.length).toBeGreaterThanOrEqual(2);
  });

  it('exports user data and permanently deletes all user data on account deletion', async () => {
    const user = await registerAgent('Eve', 'eve@test.local');
    const passport = (await request(app).get('/api/document-types')).body.items[0];
    const today = todayCalendarDate();

    await user.agent
      .post('/api/documents')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        documentTypeId: passport.id,
        nickname: 'Eve Doc',
        issueDate: addCalendarDays(today, -30),
        expiryDate: addCalendarDays(today, 120),
      });

    await user.agent
      .post('/api/records')
      .set('X-CSRF-Token', user.csrfToken)
      .send({ type: 'learning', title: 'Learned rule', note: 'Checked official source.' });

    const exp = await user.agent.get('/api/privacy/export');
    expect(exp.status).toBe(200);
    const parsedExport = JSON.parse(exp.text);
    expect(parsedExport.trackedDocuments.length).toBe(1);
    expect(parsedExport.records.length).toBe(1);

    const del = await user.agent
      .delete('/api/privacy/account')
      .set('X-CSRF-Token', user.csrfToken);
    expect(del.status).toBe(200);

    expect(await UserModel.countDocuments({ email: 'eve@test.local' })).toBe(0);
    expect(await UserDocumentModel.countDocuments({ userId: user.user.id })).toBe(0);
    expect(await RecordModel.countDocuments({ userId: user.user.id })).toBe(0);
    expect(await ReminderModel.countDocuments({ userId: user.user.id })).toBe(0);
  });
});
