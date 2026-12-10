import http from 'http';
import { createApiApp, getAllowedOrigins } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/environment.js';
import { seedDatabase } from './seed/seedDatabase.js';
import { initSocketIO } from './sockets/socketHandler.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  await connectDatabase();
  if (env.demoMode) {
    await seedDatabase();
  }

  const app = createApiApp({ mountNotFound: true });
  const httpServer = http.createServer(app);
  initSocketIO(httpServer, getAllowedOrigins());

  httpServer.listen(env.port, '0.0.0.0', () => {
    logger.info(`FindIt AI backend API listening on http://0.0.0.0:${env.port}`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start backend server', err);
  process.exit(1);
});
