import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';

const TAG = /<\/?[a-z][^>]*>/gi;
const SCRIPT = /<script[\s\S]*?<\/script>/gi;
function clean(v: any): any {
  // eslint-disable-next-line no-control-regex
  if (typeof v === 'string') return v.replace(SCRIPT, '').replace(TAG, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = clean(v[k]); }
  return v;
}
/** Strips HTML/script tags and control characters from every string in the request body (code endpoints are exempt). */
export function sanitizeBody(req: Request, _res: Response, next: NextFunction) {
  const raw = req.path.startsWith('/coding') || req.path.startsWith('/resumes/upload');
  if (!raw && req.body && typeof req.body === 'object') req.body = clean(req.body);
  next();
}
export const apiLimiter = rateLimit({ windowMs: config.rateLimit.windowMs, limit: config.rateLimit.max, standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } } });
export const authLimiter = rateLimit({ windowMs: config.rateLimit.windowMs, limit: config.rateLimit.authMax, standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again shortly.' } } });
/** Public job search: keeps one visitor from using up the site's daily Adzuna allowance. */
export const liveJobsLimiter = rateLimit({ windowMs: config.rateLimit.windowMs, limit: Math.min(20, config.rateLimit.max), standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many searches. Try again in a minute.' } } });
