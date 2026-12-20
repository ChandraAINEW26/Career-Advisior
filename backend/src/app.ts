import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { logger } from './logger.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiLimiter, sanitizeBody } from './middleware/security.js';
import { buildRouter } from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: config.isProd ? { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'", "'wasm-unsafe-eval'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:'], fontSrc: ["'self'", 'data:'], workerSrc: ["'self'", 'blob:'], connectSrc: ["'self'"], mediaSrc: ["'self'", 'blob:'] } } : false }));
  app.use(cors({ origin: config.corsOrigin, credentials: false }));
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    const t = Date.now();
    res.on('finish', () => { if (req.path.startsWith('/api')) logger.info('request', { method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - t }); });
    next();
  });
  app.use('/api', apiLimiter, sanitizeBody, buildRouter());
  app.use('/api', notFoundHandler);

  // Serve the built SPA in production (npm run build && npm start)
  const dist = config.frontendDist;
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(path.join(dist, 'index.html'));
    });
  }
  app.use(errorHandler);
  return app;
}
