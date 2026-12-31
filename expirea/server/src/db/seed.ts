import dotenv from 'dotenv';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from './connect.js';
import { loadEnv } from '../config/env.js';
import { DocumentTypeModel } from '../models/documentType.model.js';
import { UserModel } from '../models/user.model.js';
import { SEED_DOCUMENT_TYPES } from './seedData.js';
import { hashPassword } from '../utils/crypto.js';

export interface SeedResult {
  inserted: number;
  existing: number;
  adminSeeded: boolean;
}

/**
 * Idempotent seed routine: running twice creates zero duplicate document types.
 * Uses $setOnInsert so user/admin edits to existing records are never overwritten.
 */
export async function runSeed(options?: {
  adminEmail?: string;
  adminPassword?: string;
}): Promise<SeedResult> {
  let inserted = 0;
  let existing = 0;

  for (const item of SEED_DOCUMENT_TYPES) {
    const result = await DocumentTypeModel.updateOne(
      { slug: item.slug },
      { $setOnInsert: item },
      { upsert: true },
    );
    if (result.upsertedCount > 0) {
      inserted += 1;
    } else {
      existing += 1;
    }
  }

  let adminSeeded = false;
  if (options?.adminEmail && options?.adminPassword) {
    const email = options.adminEmail.trim().toLowerCase();
    const found = await UserModel.findOne({ email });
    if (!found) {
      const passwordHash = await hashPassword(options.adminPassword);
      await UserModel.create({
        name: 'Expirea Admin',
        email,
        passwordHash,
        role: 'admin',
      });
      adminSeeded = true;
    }
  }

  return { inserted, existing, adminSeeded };
}

async function main() {
  dotenv.config({ path: '../.env' });
  dotenv.config();
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);
  try {
    const result = await runSeed({
      adminEmail: env.SEED_ADMIN_EMAIL,
      adminPassword: env.SEED_ADMIN_PASSWORD,
    });
    console.log(
      `Seed complete: inserted=${result.inserted}, existing=${result.existing}, adminSeeded=${result.adminSeeded}`,
    );
  } finally {
    await disconnectDatabase();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error('Seed failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
