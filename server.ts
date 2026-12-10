import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApiApp, getAllowedOrigins } from './server/src/app.js';
import { connectDatabase } from './server/src/config/database.js';
import { seedDatabase } from './server/src/seed/seedDatabase.js';
import { initSocketIO } from './server/src/sockets/socketHandler.js';
import { errorHandler, notFoundHandler } from './server/src/middleware/errorMiddleware.js';
import { logger } from './server/src/utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

async function startUnifiedServer() {
  await connectDatabase();
  await seedDatabase();

  const app = createApiApp({ mountNotFound: false });
  const httpServer = http.createServer(app);
  initSocketIO(httpServer, getAllowedOrigins());

  app.use('/api/*', notFoundHandler);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
        allowedHosts: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use(errorHandler);

  httpServer.listen(PORT, '0.0.0.0', () => {
    logger.info(`FindIt AI unified server running on http://0.0.0.0:${PORT}`);
  });
}

startUnifiedServer().catch((err) => {
  logger.error('Unified server boot error', err);
  process.exit(1);
});
