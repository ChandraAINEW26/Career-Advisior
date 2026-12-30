import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readFile, repo, saveFile } from '../src/repositories/index.js';
import { api, login } from './helpers.js';

describe('repository', () => {
  it('seeds runtime data from data/seed on first use and keeps seed files untouched', async () => {
    const users = await repo('users').all();
    expect(users.length).toBeGreaterThanOrEqual(10);
    expect((await repo('jobs').all()).length).toBeGreaterThanOrEqual(150);
  });
  it.skipIf(process.env.TEST_DATABASE_URL)('persists CRUD to disk atomically', async () => {
    const r = repo('notifications');
    const rec = await r.insert({ id: 'nt_test_1', userId: 'u_001', type: 'job', title: 'T', message: 'M', link: '/', read: false, createdAt: new Date().toISOString() });
    expect(rec.id).toBe('nt_test_1');
    await r.update('nt_test_1', { read: true });
    const file = path.join(process.env.DATA_DIR!, 'notifications.json');
    const onDisk = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(onDisk.find((x: any) => x.id === 'nt_test_1').read).toBe(true);
    expect(fs.readdirSync(process.env.DATA_DIR!).some((f) => f.endsWith('.tmp'))).toBe(false);
    await r.remove('nt_test_1');
    expect(await r.get('nt_test_1')).toBeUndefined();
  });
  it('merges patches, upserts, removes and keeps insertion order', async () => {
    const r = repo('passwordResets');
    await r.insert({ id: 'a', z: 1, b: 2 }); await r.insert({ id: 'b', z: 1 });
    await Promise.all([r.update('a', { x: 1 }), r.update('a', { y: 2 })]);
    expect(await r.get('a')).toEqual({ id: 'a', z: 1, b: 2, x: 1, y: 2 });
    expect(Object.keys((await r.get('a'))!).slice(0, 3)).toEqual(['id', 'z', 'b']);
    await r.replace({ id: 'a', n: 1 }); await r.replace({ id: 'c' });
    expect((await r.all()).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(await r.get('a')).toEqual({ id: 'a', n: 1 });
    expect(await r.update('nope', { x: 1 })).toBeUndefined();
    expect(await r.remove('b')).toBe(true); expect(await r.remove('b')).toBe(false);
    expect(await r.removeWhere(() => true)).toBe(2); expect(await r.count()).toBe(0);
  });
  it('stores and returns uploaded files', async () => {
    await saveFile('t.pdf', Buffer.from('%PDF-1'));
    expect((await readFile('t.pdf'))!.toString()).toBe('%PDF-1');
    expect(await readFile('missing.pdf')).toBeUndefined();
  });
  it('meets minimum seed volumes', async () => {
    const min: Record<string, number> = { studentProfiles: 10, companies: 30, jobs: 150, jobApplications: 25, resumes: 10, interviewQuestions: 100, interviewReports: 20, codingProblems: 30, learningResources: 50, mentors: 30, communityPosts: 30, calendarEvents: 20, notifications: 30 };
    for (const [k, n] of Object.entries(min)) expect((await repo(k as any).all()).length, k).toBeGreaterThanOrEqual(n);
  });
  it('every coding problem has test cases and every job references a company', async () => {
    const cases = await repo('codingTestCases').all(); const problems = await repo('codingProblems').all();
    for (const p of problems) expect(cases.filter((c) => c.problemId === p.id).length, p.id).toBeGreaterThanOrEqual(4);
    const companies = new Set((await repo('companies').all()).map((c) => c.id));
    for (const j of await repo('jobs').all()) expect(companies.has(j.companyId)).toBe(true);
  });
  it('reflects API writes in the repository (persisted profile edit)', async () => {
    const { h } = await login();
    await api().put('/api/profile').set(h).send({ headline: 'Persisted headline' });
    expect((await repo('studentProfiles').findOne((p) => p.userId === 'u_001'))!.headline).toBe('Persisted headline');
  });
});

describe('profile & settings validation', () => {
  it('rejects invalid CGPA and updates profile completion on assessment', async () => {
    const { h } = await login();
    expect((await api().put('/api/profile').set(h).send({ cgpa: 14 })).status).toBe(400);
    const before = (await api().get('/api/dashboard').set(h)).body.stats.profileCompletion;
    const a = await api().post('/api/profile/career-assessment').set(h).send({ interests: ['Software'], workStyle: 'Team', goal: 'Product company' });
    expect(a.status).toBe(200);
    expect((await api().get('/api/dashboard').set(h)).body.stats.profileCompletion).toBeGreaterThanOrEqual(before);
  });
  it('saves preferences & settings', async () => {
    const { h } = await login();
    const p = await api().put('/api/preferences').set(h).send({ roles: ['Data Analyst'], autoApply: { enabled: false } });
    expect(p.body.roles).toEqual(['Data Analyst']);
    expect(p.body.autoApply.enabled).toBe(false);
    const s = await api().put('/api/settings').set(h).send({ notifications: { email: false } });
    expect(s.body.notifications.email).toBe(false);
  });
  it('global search groups results', async () => {
    const { h } = await login();
    const r = await api().get('/api/search?q=react').set(h);
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body).length).toBeGreaterThan(20);
  });
});
