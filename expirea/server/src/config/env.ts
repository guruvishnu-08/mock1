import { z } from 'zod';
import { DEFAULT_STALE_DAYS } from '@expirea/shared';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().trim().min(1).default('localhost'),
  CLIENT_ORIGIN: z
    .string()
    .trim()
    .default('http://localhost:5173')
    .transform((raw) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  MONGODB_URI: z.string().trim().default('mongodb://127.0.0.1:27017/expirea'),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  STALE_DAYS: z.coerce.number().int().min(1).max(3650).default(DEFAULT_STALE_DAYS),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  SEED_ADMIN_EMAIL: z.string().trim().email().optional(),
  SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
  USE_MEMORY_DB: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export type AppEnv = Omit<z.infer<typeof envSchema>, 'CLIENT_ORIGIN'> & {
  CLIENT_ORIGINS: string[];
};

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  const { CLIENT_ORIGIN, ...rest } = parsed.data;
  return {
    ...rest,
    CLIENT_ORIGINS: CLIENT_ORIGIN,
    COOKIE_SECURE: parsed.data.COOKIE_SECURE ?? parsed.data.NODE_ENV === 'production',
  };
}
