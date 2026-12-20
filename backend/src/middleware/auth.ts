import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { forbidden, unauthorized } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Role } from '../types.js';

export function signToken(payload: { sub: string; sid: string }, remember: boolean) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: (remember ? config.jwtRememberExpiresIn : config.jwtExpiresIn) as any });
}

/** Verifies the bearer token, the server-side session (revocable) and the account status. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : (req.query.access_token as string | undefined);
    if (!token) throw unauthorized();
    let payload: any;
    try { payload = jwt.verify(token, config.jwtSecret); } catch { throw unauthorized('Session expired. Please sign in again.'); }
    const session = await repo('sessions').get(payload.sid);
    if (!session || new Date(session.expiresAt) < new Date()) throw unauthorized('Session expired. Please sign in again.');
    const user = await repo('users').get(payload.sub);
    if (!user || user.status !== 'active') throw unauthorized('Account not available');
    req.user = { id: user.id, email: user.email, name: user.name, role: user.role, sessionId: session.id };
    next();
  } catch (e) { next(e); }
}

/** Role-based access control. Student-facing APIs allow students; mentors are students with mentorStatus=approved. */
export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden());
  next();
};
