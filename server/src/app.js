import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/environment.js';
import { UPLOADS_DIR } from './middleware/uploadMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { isMongoConnected } from './config/database.js';
import { repos } from './models/index.js';
import { analyzeItemImage } from './services/imageAnalysisService.js';
import { orchestrateInvestigation } from './agents/agentOrchestrator.js';
import { requireAuth, optionalAuth } from './middleware/authMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import lostItemRoutes from './routes/lostItemRoutes.js';
import foundItemRoutes from './routes/foundItemRoutes.js';
import matchingRoutes from './routes/matchingRoutes.js';
import verificationRoutes from './routes/verificationRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import recoveryRoutes from './routes/recoveryRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function getAllowedOrigins() {
  const origins = [
    env.clientUrl,
    env.appUrl,
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
  ].filter(Boolean);
  return Array.from(new Set(origins));
}

export function createApiApp({ mountNotFound = true } = {}) {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(new Error('CORS policy rejected origin'));
      },
      credentials: false,
    })
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests; please wait a moment.' },
  });

  app.use('/api', apiLimiter);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve safe uploaded images
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: isMongoConnected() ? 'mongodb' : 'persistent-fallback-store',
      geminiConfigured: Boolean(env.geminiApiKey),
      mode: env.geminiApiKey ? 'LIVE_AI' : 'DEMO',
      demoMode: env.demoMode,
      timestamp: new Date().toISOString(),
    });
  });

  // Core API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/lost-items', lostItemRoutes);
  app.use('/api/found-items', foundItemRoutes);
  app.use('/api/matching', matchingRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/recovery', recoveryRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/admin', adminRoutes);

  // Image intelligence preview endpoint & multi-agent activity endpoints
  app.post('/api/ai/analyze-image', optionalAuth, async (req, res, next) => {
    try {
      const { imageBase64, mimeType, hintTitle, categoryHint, colourHint } = req.body || {};
      const result = await analyzeItemImage({
        imageBase64,
        mimeType,
        hintTitle,
        categoryHint,
        colourHint,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/agents/activities', async (_req, res, next) => {
    try {
      const activities = await repos.agentActivities.find({}, { sort: { createdAt: -1 }, limit: 40 });
      res.json({ activities });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/agents/demo-run', requireAuth, async (_req, res, next) => {
    try {
      const lostItems = await repos.lostItems.find({ flagged: false }, { sort: { createdAt: -1 }, limit: 1 });
      const sample = lostItems[0];
      if (!sample) {
        return res.status(404).json({ error: 'No sample lost items available for demo run.' });
      }
      const investigation = await orchestrateInvestigation({
        subjectItem: sample,
        reportType: 'lost',
      });
      res.json({ investigation });
    } catch (err) {
      next(err);
    }
  });

  if (mountNotFound) {
    app.use('/api/*', notFoundHandler);
    app.use(errorHandler);
  }

  return app;
}
