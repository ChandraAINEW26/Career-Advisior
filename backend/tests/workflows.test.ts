import { beforeAll, describe, expect, it } from 'vitest';
import { api, login } from './helpers.js';

let h: Record<string, string>;
beforeAll(async () => { h = (await login()).h; });
const get = (p: string) => api().get(`/api${p}`).set(h);
const post = (p: string, b: object = {}) => api().post(`/api${p}`).set(h).send(b);

describe('Workflow 1: dashboard → jobs → tailor → apply → tracking', () => {
  it('runs the full flow', async () => {
    const dash = await get('/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.stats.profileCompletion).toBeGreaterThan(0);
    const jobs = await get('/jobs?tab=foryou&pageSize=50');
    expect(jobs.body.items.length).toBeGreaterThan(5);
    const target = jobs.body.items.find((j: any) => !j.application);
    expect(target.matchScore).toBeGreaterThan(0);
    const detail = await get(`/jobs/${target.id}`);
    expect(detail.body.skillMatch).toBeDefined();
    const resumes = (await get('/resumes')).body;
    const tailored = await post(`/resumes/${resumes[0].id}/tailor`, { jobId: target.id, regenerateSummary: true });
    expect(tailored.status).toBe(201);
    expect(tailored.body.after).toBeGreaterThanOrEqual(tailored.body.before);
    expect(tailored.body.resume.tailoredFor.jobId).toBe(target.id);
    const before = (await get('/applications')).body.stats.total;
    const applied = await post('/applications', { jobId: target.id, resumeId: tailored.body.resume.id });
    expect(applied.status).toBe(201);
    expect((await post('/applications', { jobId: target.id, resumeId: tailored.body.resume.id })).status).toBe(409);
    expect((await get('/applications')).body.stats.total).toBe(before + 1);
    const st = await api().patch(`/api/applications/${applied.body.id}/status`).set(h).send({ status: 'In Review' });
    expect(st.status).toBe(200);
    expect(st.body.timeline.at(-1).status).toBe('In Review');
    const notes = await get('/notifications');
    expect(notes.body.items.some((n: any) => /appl/i.test(n.title + n.message))).toBe(true);
  });
  it('auto apply is simulated, respects duplicates and weekly limits', async () => {
    const jobs = (await get('/jobs?tab=foryou&pageSize=50')).body.items.filter((j: any) => !j.application).slice(0, 2);
    const r = await post('/applications/auto-apply', { jobIds: jobs.map((j: any) => j.id) });
    expect(r.status).toBe(200);
    expect(r.body.applied.length + r.body.skipped.length).toBe(2);
    const again = await post('/applications/auto-apply', { jobIds: [jobs[0].id] });
    expect(again.body.applied.length).toBe(0);
  });
  it('saves and unsaves jobs', async () => {
    const j = (await get('/jobs?pageSize=1&tab=india')).body.items[0];
    await post(`/jobs/${j.id}/save`);
    expect((await get(`/jobs/${j.id}`)).body.saved).toBe(true);
    await api().delete(`/api/jobs/${j.id}/save`).set(h);
    expect((await get(`/jobs/${j.id}`)).body.saved).toBe(false);
  });
});

describe('Workflow 2: resume → JD compare → ATS → export', () => {
  it('analyses, compares, edits and exports a resume', async () => {
    const [resume] = (await get('/resumes')).body;
    const ats = await post(`/resumes/${resume.id}/analyze`, {});
    expect(ats.body.score).toBeGreaterThan(0);
    expect(ats.body.meta.simulated).toBe(true);
    const cmp = await post(`/resumes/${resume.id}/compare`, { jdText: 'We need a React and TypeScript developer with Docker, Kubernetes, GraphQL and AWS experience. Strong communication needed.' });
    expect(cmp.body.matched).toContain('React');
    expect(cmp.body.missing).toContain('Kubernetes');
    const upd = await api().put(`/api/resumes/${resume.id}`).set(h).send({ sections: { ...resume.sections, summary: 'Updated summary for testing the persistence of edits.' } });
    expect(upd.status).toBe(200);
    expect((await get(`/resumes/${resume.id}`)).body.sections.summary).toContain('Updated summary');
    const txt = await get(`/resumes/${resume.id}/export?format=txt`);
    expect(txt.status).toBe(200);
    expect(txt.text.toLowerCase()).toContain('arjun reddy');
    expect((await get(`/resumes/${resume.id}/export?format=exe`)).status).toBe(400);
  });
  it('rejects disallowed upload types', async () => {
    const r = await api().post('/api/resumes/upload').set(h).attach('file', Buffer.from('MZ evil'), 'virus.exe');
    expect(r.status).toBe(400);
    const ok = await api().post('/api/resumes/upload').set(h).attach('file', Buffer.from('Arjun resume text'), 'resume.txt');
    expect(ok.status).toBe(201);
  });
});

describe('Workflow 3: coach → skill gap → learning', () => {
  it('chats with the (simulated) coach and gets a learning plan', async () => {
    const m = await post('/coach/messages', { content: 'What skills am I missing for Software Engineer roles?' });
    expect(m.status).toBe(201);
    expect(m.body.reply.content.length).toBeGreaterThan(50);
    expect(m.body.reply.meta.simulated).toBe(true);
    const msgs = await get(`/coach/sessions/${m.body.session.id}/messages`);
    expect(msgs.body.length).toBe(2);
    const learn = await get('/learning');
    expect(learn.body.missing.length).toBeGreaterThan(0);
    expect(learn.body.recommended.length).toBeGreaterThan(0);
    const rid = learn.body.recommended[0].id;
    expect((await api().put(`/api/prep/resources/${rid}/progress`).set(h).send({ status: 'completed' })).status).toBe(200);
    expect((await get('/learning')).body.completedCount).toBeGreaterThan(0);
  });
  it('rejects empty chat messages', async () => { expect((await post('/coach/messages', { content: '  ' })).status).toBe(400); });
});

describe('Workflow 4: mock interview → report → prep plan', () => {
  it('completes an interview lifecycle', async () => {
    const s = await post('/interviews/sessions', { type: 'technical', role: 'Software Engineer', experience: '0 – 1 Year Experience', mode: 'text', questionCount: 4 });
    expect(s.status).toBe(201);
    expect(s.body.questions).toHaveLength(4);
    for (const q of s.body.questions.slice(0, 3)) {
      const a = await post(`/interviews/sessions/${s.body.id}/answers`, { questionId: q.questionId, transcript: 'I would use a hash map to get O(n) lookups, explain the trade-offs between time and space, and test the edge cases such as empty input.', durationSec: 60 });
      expect(a.status).toBe(200);
    }
    await post(`/interviews/sessions/${s.body.id}/answers`, { questionId: s.body.questions[3].questionId, transcript: '', durationSec: 5, skipped: true });
    const done = await post(`/interviews/sessions/${s.body.id}/complete`, { elapsedSec: 300 });
    expect(done.status).toBe(200);
    const rep = await get(`/interviews/reports/${done.body.report.id}`);
    expect(rep.status).toBe(200);
    expect(rep.body.questions).toHaveLength(4);
    expect(rep.body.overallScore).toBeGreaterThan(0);
    const again = await post(`/interviews/sessions/${s.body.id}/complete`, {});
    expect(again.body.report.id).toBe(rep.body.id); // completing twice is idempotent
    const all = await get('/reports');
    expect(all.body.items.some((r: any) => r.id === rep.body.id)).toBe(true);
    const plan = await post('/prep/plan/generate', {});
    expect(plan.status).toBe(200);
    expect(plan.body.weeks.length).toBeGreaterThan(0);
    const retake = await post(`/interviews/reports/${rep.body.id}/retake`);
    expect(retake.status).toBe(201);
  });
  it('validates interview configuration', async () => { expect((await post('/interviews/sessions', { type: 'x', role: '', experience: '', mode: 'voice' })).status).toBe(400); });
});

describe('Workflow 5: code test → submission → report', () => {
  it('runs the coding assessment end to end without executing code on the server', async () => {
    const s = await post('/coding/sessions', { role: 'Software Engineer', experience: '0 – 1 Year', count: 2 });
    expect(s.status).toBe(201);
    const p = s.body.problems[0];
    expect(p.testCases.length).toBeGreaterThan(2);
    const run = await post('/coding/run', { problemId: p.id, language: 'python', code: 'def f():\n    return 1' });
    expect(run.body.simulated).toBe(true);
    const sub = await post(`/coding/sessions/${s.body.id}/submissions`, { problemId: p.id, language: 'javascript', code: 'function x(){}', executionMode: 'browser-sandbox', results: p.testCases.map((t: any) => ({ testId: t.id, passed: true })) });
    expect(sub.status).toBe(201);
    expect(sub.body.passedCount).toBe(p.testCases.length);
    const done = await post(`/coding/sessions/${s.body.id}/complete`);
    expect(done.status).toBe(200);
    const rep = await get(`/coding/reports/${done.body.report.id}`);
    expect(rep.status).toBe(200);
    expect(rep.body.problems.length).toBe(2);
    expect(rep.body.testCasesTotal).toBeGreaterThan(0);
    expect((await post(`/coding/sessions/${s.body.id}/submissions`, { problemId: p.id, language: 'javascript', code: 'x', executionMode: 'simulated' })).status).toBe(400);
  });
  it('rejects an empty submission', async () => {
    const s = await post('/coding/sessions', { role: 'Software Engineer', experience: '0 – 1 Year', count: 1 });
    expect((await post(`/coding/sessions/${s.body.id}/submissions`, { problemId: s.body.problems[0].id, language: 'python', code: '', executionMode: 'simulated' })).status).toBe(400);
  });
});

describe('Workflow 6: community → find mentor → connect → request', () => {
  it('posts, comments, likes, bookmarks and connects with a mentor', async () => {
    const p = await post('/community/posts', { title: 'My TCS interview experience', body: 'I attended the TCS Digital interview and here is how it went in detail.', category: 'Interview Experience', tags: ['TCS'] });
    expect(p.status).toBe(201);
    expect((await post(`/community/posts/${p.body.id}/comments`, { content: 'Great post!' })).status).toBe(201);
    expect((await post(`/community/posts/${p.body.id}/like`)).status).toBe(200);
    expect((await post(`/community/posts/${p.body.id}/bookmark`)).status).toBe(200);
    const mine = await get('/community/posts?mine=true');
    expect(mine.body.items.some((x: any) => x.id === p.body.id && x.liked && x.bookmarked)).toBe(true);
    const upd = await api().put(`/api/community/posts/${p.body.id}`).set(h).send({ title: 'Updated title' });
    expect(upd.body.title).toBe('Updated title');
    const mentors = await get('/mentors?pageSize=30');
    const m = mentors.body.items.find((x: any) => !x.requestStatus);
    expect((await post(`/mentors/${m.id}/connect`, { message: 'short' })).status).toBe(400);
    const c = await post(`/mentors/${m.id}/connect`, { message: 'Hi, I would love guidance on DSA preparation.' });
    expect(c.status).toBe(201);
    expect((await post(`/mentors/${m.id}/connect`, { message: 'Hi again, another request please.' })).status).toBe(409);
    expect((await get('/mentor-requests/outgoing')).body.some((r: any) => r.id === c.body.id)).toBe(true);
    expect((await api().delete(`/api/community/posts/${p.body.id}`).set(h)).status).toBe(200);
  });
  it('prevents editing other users posts', async () => {
    const other = (await get('/community/posts?pageSize=50')).body.items.find((x: any) => !x.mine);
    expect((await api().put(`/api/community/posts/${other.id}`).set(h).send({ title: 'Hacked' })).status).toBe(403);
    expect((await api().delete(`/api/community/posts/${other.id}`).set(h)).status).toBe(403);
  });
});

describe('Workflow 7: become a mentor → eligibility → status', () => {
  it('rejects ineligible applications and approves eligible ones', async () => {
    const d = (await login('divya.sharma@example.com', 'NewPass@123').catch(() => login('divya.sharma@example.com'))).h;
    const form = { currentRole: 'Software Engineer', company: 'Acme', yearsExperience: '2', domain: 'Software', crackedInterview: false, outcome: 'Placed', willingToSupport: true, commitHours: true, areas: ['DSA'], days: ['Sat'], time: 'Evenings (6–9 PM)' };
    const el = await api().post('/api/mentor/eligibility').set(d).send(form);
    expect(el.body.eligible).toBe(false);
    const rej = await api().post('/api/mentor/apply').set(d).send(form);
    expect(rej.body.mentorStatus).toBe('none');
    const ok = await api().post('/api/mentor/apply').set(d).send({ ...form, crackedInterview: true });
    expect(ok.status).toBe(201);
    expect(ok.body.mentorStatus).toBe('approved');
    expect((await api().get('/api/auth/me').set(d)).body.mentorStatus).toBe('approved');
    expect((await api().post('/api/mentor/apply').set(d).send({ ...form, crackedInterview: true })).status).toBe(409);
    const list = await api().get('/api/mentors?pageSize=50').set(h);
    expect(list.body.items.some((m: any) => m.name === 'Divya Sharma')).toBe(true);
  });
});

describe('Workflow 8: application → interview scheduling → calendar → notifications', () => {
  it('schedules an interview and creates a calendar event + notification', async () => {
    const apps = (await get('/applications?pageSize=50')).body.items.filter((a: any) => ['Applied', 'In Review'].includes(a.status));
    const a = apps[0];
    const start = new Date(Date.now() + 3 * 86400000);
    const r = await post(`/applications/${a.id}/schedule-interview`, { start: start.toISOString(), end: new Date(start.getTime() + 3600000).toISOString(), location: 'Google Meet', reminderMinutes: 30 });
    expect(r.status).toBe(201);
    const ev = (await get('/calendar/events')).body.find((e: any) => e.applicationId === a.id && e.type === 'interview');
    expect(ev).toBeTruthy();
    expect((await get(`/applications/${a.id}`)).body.status).toBe('Interview Scheduled');
    expect((await get('/notifications')).body.items.some((n: any) => /interview/i.test(n.title))).toBe(true);
    const upd = await api().put(`/api/calendar/events/${ev.id}`).set(h).send({ title: 'Round 2' });
    expect(upd.body.title).toBe('Round 2');
    expect((await post('/calendar/events', { title: 'Bad', start: start.toISOString(), end: new Date(start.getTime() - 1000).toISOString() })).status).toBe(400);
    const sync = await post('/calendar/sync/outlook');
    expect(sync.status).toBe(200);
    expect((await api().delete(`/api/calendar/events/${ev.id}`).set(h)).status).toBe(200);
  });
  it('marks notifications read', async () => {
    const n = (await get('/notifications?unread=true')).body;
    expect(n.unreadCount).toBeGreaterThan(0);
    await post('/notifications/read-all');
    expect((await get('/notifications/unread-count')).body.count).toBe(0);
  });
});
