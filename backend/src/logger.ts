import { config } from './config.js';

type Level = 'debug' | 'info' | 'warn' | 'error';
const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const min: Level = (process.env.LOG_LEVEL as Level) || (process.env.VITEST ? 'error' : 'info');

function emit(level: Level, msg: string, meta?: Record<string, unknown>) {
  if (order[level] < order[min]) return;
  const line = { ts: new Date().toISOString(), level, msg, env: config.nodeEnv, ...meta };
  (level === 'error' ? console.error : console.log)(JSON.stringify(line));
}
export const logger = {
  debug: (m: string, x?: Record<string, unknown>) => emit('debug', m, x),
  info: (m: string, x?: Record<string, unknown>) => emit('info', m, x),
  warn: (m: string, x?: Record<string, unknown>) => emit('warn', m, x),
  error: (m: string, x?: Record<string, unknown>) => emit('error', m, x),
};
