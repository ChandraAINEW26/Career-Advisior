import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  try { process.loadEnvFile(envFile); } catch { /* ignore malformed env file */ }
}

const env = process.env;
const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

export const config = {
  nodeEnv: env.NODE_ENV || 'development',
  isProd: env.NODE_ENV === 'production',
  port: num(env.PORT, 4000),
  corsOrigin: (env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map((s) => s.trim()),
  jwtSecret: env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: env.JWT_EXPIRES_IN || '8h',
  jwtRememberExpiresIn: env.JWT_REMEMBER_EXPIRES_IN || '7d',
  seedDir: path.resolve(env.SEED_DIR || path.join(ROOT, 'data', 'seed')),
  dataDir: path.resolve(env.DATA_DIR || path.join(ROOT, 'data', 'runtime')),
  /** When set, all data (and uploaded files) live in PostgreSQL; otherwise the JSON store in dataDir is used. */
  databaseUrl: env.DATABASE_URL || '',
  databaseSsl: env.DATABASE_SSL === 'true',
  databasePoolMax: num(env.DATABASE_POOL_MAX, 5),
  frontendDist: path.resolve(env.FRONTEND_DIST || path.join(ROOT, 'frontend', 'dist')),
  uploadMaxMb: num(env.UPLOAD_MAX_MB, 2),
  rateLimit: { windowMs: num(env.RATE_LIMIT_WINDOW_MS, 60_000), max: num(env.RATE_LIMIT_MAX, 600), authMax: num(env.RATE_LIMIT_AUTH_MAX, 30) },
  /** Real job listings (https://developer.adzuna.com). Off until both keys are set. */
  adzuna: { appId: env.ADZUNA_APP_ID || '', appKey: env.ADZUNA_APP_KEY || '', country: (env.ADZUNA_COUNTRY || 'in').toLowerCase().replace(/[^a-z]/g, ''), dailyLimit: num(env.ADZUNA_DAILY_LIMIT, 100), baseUrl: env.ADZUNA_BASE_URL || 'https://api.adzuna.com/v1/api' },
  ai: {
    mode: (env.AI_MODE || 'auto').toLowerCase() as 'auto' | 'mock' | 'live',
    provider: (env.AI_PROVIDER || 'anthropic').toLowerCase() as 'openai' | 'azure' | 'anthropic',
    openai: { apiKey: env.OPENAI_API_KEY || '', model: env.OPENAI_MODEL || 'gpt-4o-mini', baseUrl: env.OPENAI_BASE_URL || 'https://api.openai.com/v1' },
    azure: { apiKey: env.AZURE_OPENAI_API_KEY || '', endpoint: env.AZURE_OPENAI_ENDPOINT || '', deployment: env.AZURE_OPENAI_DEPLOYMENT || '', apiVersion: env.AZURE_OPENAI_API_VERSION || '2024-06-01' },
    anthropic: { apiKey: env.ANTHROPIC_API_KEY || '', model: env.ANTHROPIC_MODEL || 'claude-sonnet-5-6', effort: env.ANTHROPIC_EFFORT ?? 'low', baseUrl: env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com' },
    timeoutMs: num(env.AI_TIMEOUT_MS, 60_000),
    /** Live calls allowed per day. They cap spending if an account is misused; a full mock interview uses about 14. */
    dailyPerUser: num(env.AI_DAILY_LIMIT_PER_USER, 100),
    dailyTotal: num(env.AI_DAILY_LIMIT_TOTAL, 1000),
  },
};
