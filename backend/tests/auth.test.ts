import { describe, expect, it } from 'vitest';
import { api, login } from './helpers.js';

describe('authentication & sessions', () => {
  it('rejects invalid credentials without revealing which field is wrong', async () => {
    const r = await api().post('/api/auth/login').send({ email: 'arjun.reddy@example.com', password: 'Wrong@1234' });
    expect(r.status).toBe(401);
    const r2 = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Wrong@1234' });
    expect(r2.status).toBe(401);
    expect(r2.body.error.message).toBe(r.body.error.message);
  });
  it('validates login payload', async () => {
    const r = await api().post('/api/auth/login').send({ email: 'not-an-email', password: '' });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('VALIDATION_ERROR');
  });
  it('logs in, returns /auth/me and never exposes the password hash', async () => {
    const { h, user } = await login();
    expect(user.passwordHash).toBeUndefined();
    const me = await api().get('/api/auth/me').set(h);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('arjun.reddy@example.com');
    expect(JSON.stringify(me.body)).not.toContain('passwordHash');
  });
  it('requires a token for protected routes and revokes it on logout', async () => {
    expect((await api().get('/api/dashboard')).status).toBe(401);
    const { h } = await login();
    expect((await api().get('/api/dashboard').set(h)).status).toBe(200);
    expect((await api().post('/api/auth/logout').set(h)).status).toBe(200);
    expect((await api().get('/api/dashboard').set(h)).status).toBe(401);
  });
  it('registers a new student with password policy + duplicate protection', async () => {
    const weak = await api().post('/api/auth/register').send({ name: 'Test User', email: 'tu@example.com', password: 'weak' });
    expect(weak.status).toBe(400);
    const ok = await api().post('/api/auth/register').send({ name: 'Test User', email: 'tu@example.com', password: 'Strong@123' });
    expect(ok.status).toBe(201);
    expect(ok.body.user.role).toBe('student');
    const dup = await api().post('/api/auth/register').send({ name: 'Test User', email: 'TU@example.com', password: 'Strong@123' });
    expect(dup.status).toBe(409);
  });
  it('supports forgot/reset password flow and invalidates the old password', async () => {
    const f = await api().post('/api/auth/forgot-password').send({ email: 'divya.sharma@example.com' });
    expect(f.status).toBe(200);
    const token = f.body.devResetToken;
    expect(token).toBeTruthy();
    const bad = await api().post('/api/auth/reset-password').send({ token: 'nope', password: 'NewPass@123' });
    expect(bad.status).toBe(400);
    const r = await api().post('/api/auth/reset-password').send({ token, password: 'NewPass@123' });
    expect(r.status).toBe(200);
    expect((await api().post('/api/auth/login').send({ email: 'divya.sharma@example.com', password: 'Demo@1234' })).status).toBe(401);
    expect((await api().post('/api/auth/login').send({ email: 'divya.sharma@example.com', password: 'NewPass@123' })).status).toBe(200);
  });
  it('does not leak whether an email exists on forgot-password', async () => {
    const r = await api().post('/api/auth/forgot-password').send({ email: 'ghost@example.com' });
    expect(r.status).toBe(200);
  });
});

describe('RBAC', () => {
  it('blocks students from admin endpoints and allows placement officers', async () => {
    const s = await login();
    expect((await api().get('/api/admin/overview').set(s.h)).status).toBe(403);
    const t = await login('tpo@careeraccelerator.example.com');
    const r = await api().get('/api/admin/overview').set(t.h);
    expect(r.status).toBe(200);
  });
  it('blocks recruiters from the student experience', async () => {
    const rc = await login('recruiter@careeraccelerator.example.com');
    expect((await api().get('/api/jobs').set(rc.h)).status).toBe(403);
  });
});

describe('security hardening', () => {
  it('sets security headers and strips HTML from bodies', async () => {
    const { h } = await login();
    const r = await api().get('/api/health');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    const p = await api().post('/api/community/posts').set(h).send({ title: '<script>alert(1)</script>Hello', body: 'This is a long enough body <b>text</b> for the post.', category: 'Interview Experience' });
    expect(p.status).toBe(201);
    expect(p.body.title).not.toContain('<script>');
  });
  it('returns JSON 404 for unknown API routes', async () => {
    const { h } = await login();
    const r = await api().get('/api/does-not-exist').set(h);
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe('NOT_FOUND');
  });
});
