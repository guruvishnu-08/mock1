import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { runSeed } from '../db/seed.js';
import { DocumentTypeModel } from '../models/documentType.model.js';
import { UserDocumentModel } from '../models/userDocument.model.js';
import { UserModel } from '../models/user.model.js';
import { SEED_DOCUMENT_TYPES } from '../db/seedData.js';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
});

afterAll(async () => {
  await disconnectDatabase();
  await mongod.stop();
});

beforeEach(async () => {
  await DocumentTypeModel.deleteMany({});
  await UserDocumentModel.deleteMany({});
  await UserModel.deleteMany({});
});

describe('Mongoose models & idempotent seed', () => {
  it('seeds all 6 unverified document types and creates zero duplicates when run twice', async () => {
    const first = await runSeed();
    expect(first.inserted).toBe(SEED_DOCUMENT_TYPES.length);
    expect(first.existing).toBe(0);

    const second = await runSeed();
    expect(second.inserted).toBe(0);
    expect(second.existing).toBe(SEED_DOCUMENT_TYPES.length);

    const count = await DocumentTypeModel.countDocuments({});
    expect(count).toBe(6);

    const docs = await DocumentTypeModel.find({}).lean();
    for (const doc of docs) {
      expect(doc.status).toBe('unverified');
      expect(doc.lastVerified).toBeNull();
      expect(doc.sources).toEqual([]);
    }
  });

  it('rejects marking a DocumentType verified without sourceUrl and lastVerified', async () => {
    await expect(
      DocumentTypeModel.create({
        slug: 'bad-verified',
        name: 'Bad Verified',
        category: 'Test',
        region: 'India',
        authority: 'Test Auth',
        validityRule: 'Rule',
        renewalWindow: 'Window',
        status: 'verified',
        sources: [],
        lastVerified: null,
      }),
    ).rejects.toThrow(/verified/i);
  });

  it('rejects a UserDocument whose expiryDate is not after issueDate', async () => {
    const user = await UserModel.create({
      name: 'Test User',
      email: 'model@test.local',
      passwordHash: 'hashed-password',
      role: 'user',
    });
    const docType = await DocumentTypeModel.create(SEED_DOCUMENT_TYPES[0]);

    await expect(
      UserDocumentModel.create({
        userId: user._id,
        documentTypeId: docType._id,
        nickname: 'Invalid dates',
        issueDate: '2026-06-15',
        expiryDate: '2026-06-15',
      }),
    ).rejects.toThrow(/expiryDate/i);
  });
});
