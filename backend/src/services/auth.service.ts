import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { badRequest, conflict, unauthorized } from '../errors.js';
import { signToken } from '../middleware/auth.js';
import { repo } from '../repositories/index.js';
import type { PublicUser, User } from '../types.js';
import { newId, nowIso } from '../utils.js';
import { emptySections } from './resume.service.js';

export const publicUser = (u: User): PublicUser => ({ id: u.id, email: u.email, name: u.name, role: u.role, avatarColor: u.avatarColor, mentorStatus: u.mentorStatus });
const COLORS = ['#6C47EA', '#0A66C2', '#E11D48', '#059669', '#D97706', '#0EA5E9', '#7C3AED', '#DB2777'];

async function startSession(user: User, remember: boolean, userAgent?: string) {
  const sid = newId('ses');
  const ttl = remember ? 7 * 86400000 : 8 * 3600000;
  await repo('sessions').insert({ id: sid, userId: user.id, createdAt: nowIso(), expiresAt: new Date(Date.now() + ttl).toISOString(), userAgent: (userAgent || '').slice(0, 160) });
  await repo('users').update(user.id, { lastLoginAt: nowIso() });
  return { token: signToken({ sub: user.id, sid }, remember), sessionId: sid, expiresAt: new Date(Date.now() + ttl).toISOString() };
}
export async function login(email: string, password: string, remember: boolean, userAgent?: string) {
  const user = await repo<User>('users').findOne((u) => u.email.toLowerCase() === email.toLowerCase().trim());
  // Constant-ish time: always run a compare to avoid user enumeration by timing.
  const ok = await bcrypt.compare(password, user?.passwordHash || '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi');
  if (!user || !ok) throw unauthorized('Invalid email or password');
  if (user.status !== 'active') throw unauthorized('This account is disabled');
  return { ...(await startSession(user, remember, userAgent)), user: publicUser(user) };
}
export async function register(input: { name: string; email: string; password: string; degree?: string; branch?: string; college?: string; targetRole?: string }, userAgent?: string) {
  const exists = await repo('users').findOne((u) => u.email.toLowerCase() === input.email.toLowerCase());
  if (exists) throw conflict('An account with this email already exists');
  const id = newId('u');
  const user: User = { id, email: input.email.toLowerCase(), name: input.name, role: 'student', passwordHash: await bcrypt.hash(input.password, 10), status: 'active', avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)], mentorStatus: 'none', createdAt: nowIso(), emailVerified: false };
  await repo('users').insert(user);
  const role = input.targetRole || 'Software Engineer';
  await repo('studentProfiles').insert({
    id: newId('sp'), userId: id, fullName: input.name, headline: `${input.degree || 'B.Tech'} student | Aspiring ${role}`, persona: 'The Career Explorer', degree: input.degree || 'B.Tech', branch: input.branch || 'Computer Science (CSE)', college: input.college || '', graduationYear: new Date().getFullYear() + 1, cgpa: 0, age: 21, location: '', phone: '', email: user.email, linkedin: '', github: '', portfolio: '', about: '', quote: '', experienceLevel: '0 – 1 Year Experience', targetRole: role,
    skills: [], education: [], projects: [], internships: [], certifications: [], languages: [{ name: 'English', level: 'Professional' }], careerReadiness: { 'Programming fundamentals': 0, 'Academic projects': 0, 'Resume readiness': 0, 'Interview confidence': 0, 'Professional networking': 0, 'Industry exposure': 0 }, profileCompletion: 10, weeklyApplyLimit: 20, careerAssessmentDone: false, updatedAt: nowIso(),
  });
  void emptySections;
  await repo('notifications').insert({ id: newId('nt'), userId: id, type: 'system', title: 'Welcome to AI Career Accelerator', message: 'Complete your profile and upload a resume to get personalised job matches.', link: '/profile', read: false, createdAt: nowIso() });
  return { ...(await startSession(user, false, userAgent)), user: publicUser(user) };
}
export async function logout(sessionId: string) { await repo('sessions').remove(sessionId); }
export async function me(userId: string) { const u = await repo<User>('users').get(userId); if (!u) throw unauthorized(); return publicUser(u); }
export async function listSessions(userId: string, current: string) { return (await repo('sessions').find((s) => s.userId === userId)).map((s) => ({ ...s, current: s.id === current })); }
export async function revokeSession(userId: string, id: string) { const s = await repo('sessions').get(id); if (!s || s.userId !== userId) throw badRequest('Session not found'); await repo('sessions').remove(id); }
export async function changePassword(userId: string, current: string, next: string) {
  const u = await repo<User>('users').get(userId);
  if (!u || !(await bcrypt.compare(current, u.passwordHash))) throw badRequest('Current password is incorrect');
  await repo('users').update(userId, { passwordHash: await bcrypt.hash(next, 10) });
}
/** Generic response regardless of account existence. In non-production the reset token is returned so the flow can be demoed without email. */
export async function forgotPassword(email: string) {
  const user = await repo<User>('users').findOne((u) => u.email.toLowerCase() === email.toLowerCase().trim());
  let devToken: string | undefined;
  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    await repo('passwordResets').insert({ id: newId('pr'), userId: user.id, tokenHash: crypto.createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 30 * 60000).toISOString(), used: false });
    if (!config.isProd) devToken = token;
  }
  return { message: 'If an account exists for this email, a password reset link has been sent.', ...(devToken ? { devResetToken: devToken, devNote: 'Email delivery is simulated; this token is only returned outside production.' } : {}) };
}
export async function resetPassword(token: string, password: string) {
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const rec = await repo('passwordResets').findOne((r) => r.tokenHash === hash && !r.used && new Date(r.expiresAt) > new Date());
  if (!rec) throw badRequest('Reset link is invalid or has expired');
  await repo('users').update(rec.userId, { passwordHash: await bcrypt.hash(password, 10) });
  await repo('passwordResets').update(rec.id, { used: true });
  await repo('sessions').removeWhere((s) => s.userId === rec.userId);
}
