import dotenv from 'dotenv';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';
import { runSeed } from './db/seed.js';

dotenv.config({ path: '../.env' });
dotenv.config();

async function bootstrap() {
  const env = loadEnv();
  let memoryServer: { stop: () => Promise<boolean> } | null = null;

  if (env.USE_MEMORY_DB) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = (memoryServer as unknown as { getUri: () => string }).getUri();
    await connectDatabase(uri);
    await runSeed({
      adminEmail: env.SEED_ADMIN_EMAIL,
      adminPassword: env.SEED_ADMIN_PASSWORD,
    });
    console.log('Connected to in-memory MongoDB and seeded sample data.');
  } else {
    try {
      await connectDatabase(env.MONGODB_URI);
      console.log('Connected to MongoDB.');
    } catch (err) {
      console.warn(
        'MongoDB connection unavailable at startup (server still running for health checks):',
        err instanceof Error ? err.message : 'Connection failed',
      );
    }
  }

  const app = createApp({ env });
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`Expirea server listening at http://${env.HOST}:${env.PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDatabase();
    if (memoryServer) {
      await memoryServer.stop();
    }
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Expirea server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
