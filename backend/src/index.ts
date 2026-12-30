import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logger.js';
import { aiService } from './ai/index.js';
import { initStorage, storageKind } from './repositories/index.js';

if (config.isProd && config.jwtSecret === 'dev-only-secret-change-me') {
  logger.error('JWT_SECRET must be set in production');
  process.exit(1);
}
try { await initStorage(); } catch (e) {
  logger.error('Could not connect to PostgreSQL', { error: (e as Error).message });
  process.exit(1);
}
const app = createApp();
app.listen(config.port, () => {
  const ai = aiService.status();
  logger.info('AI Career Accelerator API started', { port: config.port, env: config.nodeEnv, storage: storageKind, ...(storageKind === 'json' ? { dataDir: config.dataDir } : {}), aiMode: ai.effectiveMode, aiProvider: ai.provider });
});
