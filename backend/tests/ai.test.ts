import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAiLimits } from '../src/ai/context.js';
import { evaluateAnswer } from '../src/ai/mock.js';
import { config } from '../src/config.js';
import { api, login } from './helpers.js';

const fixture = (n: string) => path.join(import.meta.dirname, 'fixtures', n);
let h: Record<string, string>;
const post = (u: string, b: object = {}) => api().post(`/api${u}`).set(h).send(b);
beforeAll(async () => { h = (await login('chandra@example.com', 'test@1234')).h; });

describe('AI tools in simulated mode', () => {
  for (const file of ['resume.pdf', 'resume.docx']) {
    it(`reads the contents of ${file} instead of copying the profile`, async () => {
      const r = await api().post('/api/resumes/upload').set(h).attach('file', fixture(file));
      expect(r.status).toBe(201);
      const s = r.body.sections;
      expect(s.personal).toMatchObject({ fullName: 'Kavya Menon', headline: 'Backend Developer', email: 'kavya.menon@example.com', phone: '+91 98765 43210', linkedin: 'linkedin.com/in/kavyamenon' });
      expect(s.summary).toContain('reliable web services');
      expect(s.experience).toHaveLength(2);
      expect(s.experience[0]).toMatchObject({ title: 'Software Engineer Intern', company: 'Acme Labs', location: 'Hyderabad', start: 'Jan 2025', end: 'Jun 2025' });
      expect(s.experience[0].bullets).toHaveLength(2);
      expect(s.projects.map((p: any) => p.name)).toEqual(['Hostel Finder', 'Expense Tracker']);
      expect(s.projects[0].tech).toEqual(['React', 'Node.js', 'MongoDB']);
      expect(s.education).toHaveLength(2);
      expect(s.education[0]).toMatchObject({ degree: 'Master of Computer Applications', institution: 'Osmania University', start: '2023', end: '2025', grade: 'CGPA: 8.4/10' });
      expect(s.skills).toEqual(['Java', 'Python', 'JavaScript', 'Spring Boot', 'React', 'PostgreSQL', 'Docker', 'Git']);
      expect(s.certifications[0]).toMatchObject({ name: 'AWS Cloud Practitioner', year: '2025' });
      expect(s.languages[1]).toEqual({ name: 'Telugu', level: 'Native' });
      expect(r.body.parsing.missing).toEqual([]);
    });
  }
  it('explains when a file has no readable text', async () => {
    const r = await api().post('/api/resumes/upload').set(h).attach('file', Buffer.from('%PDF-1.4 broken'), 'scan.pdf');
    expect(r.status).toBe(400);
    expect(r.body.error.message).toMatch(/No text could be read/);
  });
  it('writes a sensible summary for an empty resume and never invents numbers', async () => {
    const r = (await post('/resumes', { title: 'Blank' })).body;
    const s = (await post(`/resumes/${r.id}/ai/summary`)).body.data;
    expect(s).not.toMatch(/undefined|skilled in \.|skilled in ,/);
    const b = (await post(`/resumes/${r.id}/ai/bullets`, { bullets: ['Worked on the login page'] })).body.data;
    expect(b[0].improved).not.toMatch(/\d/);
    const review = (await post(`/resumes/${r.id}/ai/review`)).body.data;
    expect(review.fixes.length).toBeGreaterThan(0);
  });
  it('does not pass a fluent answer that is off topic', () => {
    const a = 'For example, in my internship I added an index to the database, which improved the report from 40 seconds to 9 because lookups were faster.';
    expect(evaluateAnswer({ category: 'technical', keywords: ['container', 'image', 'kernel'] }, a).score).toBeLessThan(4);
    expect(evaluateAnswer({ category: 'technical', keywords: ['index', 'lookup', 'database'] }, a).score).toBeGreaterThanOrEqual(7);
  });
  it('coach reads attached files, and compares an attached job description', async () => {
    const a = await api().post('/api/coach/attachments').set(h).attach('file', fixture('resume.pdf'));
    expect(a.body.readable).toBe(true);
    expect(a.body.text).toBeUndefined();
    const m = await post('/coach/messages', { content: 'Review this', attachmentIds: [a.body.id] });
    expect(m.body.reply.content).toMatch(/resume\.pdf[\s\S]*\/100/);
    const jd = await api().post('/api/coach/attachments').set(h).attach('file', Buffer.from('Job description\nRequirements: Java, Spring Boot, Kubernetes'), 'jd.txt');
    const c = await post('/coach/messages', { content: 'Do I fit?', attachmentIds: [jd.body.id] });
    expect(c.body.reply.content).toContain('Kubernetes');
  });
  it('gives a study guide and updates readiness when a skill is added', async () => {
    const before = (await api().get('/api/learning').set(h)).body;
    const skill = before.missing[0].name;
    const g = await post('/learning/guide', { skill });
    expect(g.body.steps.length).toBeGreaterThan(2);
    await post('/learning/skills', { skill, level: 3 });
    const after = (await api().get('/api/learning').set(h)).body;
    expect(after.missing.some((x: any) => x.name === skill)).toBe(false);
    expect(after.readiness).toBeGreaterThan(before.readiness);
    expect((await api().get('/api/learning?role=Data Analyst').set(h)).body.role).toBe('Data Analyst');
  });
});

// A stand-in for the Anthropic Messages API that enforces its current request rules.
describe('AI tools in live mode', () => {
  let server: http.Server; let calls: any[] = []; let broken = false;
  const reply = (p: string): unknown => {
    if (p.includes('Copy this resume')) return { personal: { fullName: 'Live Name', email: 'live@example.com' }, summary: 'S', experience: [{ title: 'Dev', company: 'Co', bullets: ['Did a thing', null] }], education: [], skills: ['Go', 'Go'], projects: null, certifications: [], languages: [] };
    if (p.includes('spoken interview questions')) return { questions: Array.from({ length: 3 }, (_, i) => ({ question: `Generated question number ${i + 1}?`, category: 'technical', keywords: ['secret-marking-point'] })) };
    if (p.includes('Evaluate a spoken')) return { score: 8, feedback: ['Specific'], improvements: ['Shorter'], suggestedAnswer: 'Model answer' };
    if (p.includes('Summarise this')) return { strengths: ['Live strength'], improvements: ['I'], nextSteps: ['N'] };
    if (p.includes('4-week')) return { focusAreas: ['Go'], rationale: 'R', weeks: [1, 2, 3, 4].map((n) => ({ title: `W${n}`, goal: 'G', topics: ['T'], resourceIds: ['made-up-id'] })) };
    if (p.includes('Rewrite each')) return { items: ['Better one', 'Better two'] };
    if (p.includes('Reword this')) return { experience: [], projects: [] };
    return { verdict: 'V', strengths: [], fixes: [{ section: 'S', problem: 'P', fix: 'F' }], why: 'W', steps: [1, 2, 3].map(() => ({ title: 'T', detail: 'D', hours: 2 })), project: 'P', questions: ['Q'] };
  };
  beforeAll(async () => {
    server = http.createServer((req, res) => {
      let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => {
        const body = JSON.parse(b); calls.push(body);
        const bad = 'temperature' in body || body.output_config?.effort !== 'low' || body.max_tokens < 3000 || body.messages.at(-1).role !== 'user' || body.messages.some((m: any) => !m.content);
        res.writeHead(broken ? 529 : bad ? 400 : 200, { 'content-type': 'application/json' });
        const p = body.messages.at(-1).content as string;
        const text = body.system.includes('valid JSON') ? `\`\`\`json\n${JSON.stringify(reply(p))}\n\`\`\`` : 'Live text reply';
        res.end(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text }] }));
      });
    });
    await new Promise<void>((r) => { server.listen(0, '127.0.0.1', r); });
    Object.assign(config.ai, { mode: 'live', provider: 'anthropic' });
    Object.assign(config.ai.anthropic, { apiKey: 'test-key', effort: 'low', baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
  });
  beforeEach(() => { calls = []; broken = false; config.ai.dailyPerUser = 100; resetAiLimits(); });
  afterAll(() => { config.ai.mode = 'mock'; server.close(); });

  it('reads, reviews and rewrites resumes', async () => {
    const r = await api().post('/api/resumes/upload').set(h).attach('file', fixture('resume.pdf'));
    expect(r.body.meta.mode).toBe('live');
    expect(calls[0].messages[0].content).toContain('Reduced report generation time');
    expect(r.body.sections).toMatchObject({ personal: { fullName: 'Live Name' }, skills: ['Go'], projects: [] });
    expect(r.body.sections.experience[0].bullets).toEqual(['Did a thing']);
    expect((await post(`/resumes/${r.body.id}/ai/bullets`, { bullets: ['one one', 'two two'] })).body.data[1]).toEqual({ original: 'two two', improved: 'Better two' });
    expect((await post(`/resumes/${r.body.id}/ai/review`)).body.data.verdict).toBe('V');
    // The model returned the wrong number of bullets: keep the student's own wording.
    const t = await post(`/resumes/${r.body.id}/tailor`, { jdText: 'We need Go and Kubernetes engineers for backend work', keywords: [] });
    expect(t.body.reworded).toBe(false);
    expect(t.body.resume.sections.experience[0].bullets).toEqual(['Did a thing']);
    expect(t.body.resume.sections.summary).toBe('Live text reply');
  });
  it('sends attachment text to the coach and keeps it for follow-ups', async () => {
    const a = await api().post('/api/coach/attachments').set(h).attach('file', fixture('resume.docx'));
    const m = await post('/coach/messages', { content: 'Review this', attachmentIds: [a.body.id] });
    expect(m.body.reply).toMatchObject({ content: 'Live text reply', meta: { mode: 'live' } });
    expect(calls.at(-1).messages.at(-1).content).toContain('Acme Labs');
    await post('/coach/messages', { sessionId: m.body.session.id, content: 'And the second job?' });
    expect(calls.at(-1).messages[0].content).toContain('Brightcode');
  });
  it('generates interview questions, hides marking points, and scores with the model', async () => {
    const s = await post('/interviews/sessions', { type: 'technical', role: 'Backend Developer', experience: 'Fresher', mode: 'text', questionCount: 3 });
    expect(s.body.source).toBe('live');
    expect(JSON.stringify(s.body)).not.toContain('secret-marking-point');
    const [q1] = s.body.questions;
    const saved = await post(`/interviews/sessions/${s.body.id}/answers`, { questionId: q1.questionId, transcript: 'I would add an index on the lookup column first', durationSec: 20 });
    expect(JSON.stringify(saved.body)).not.toContain('secret-marking-point');
    expect(JSON.stringify((await api().get(`/api/interviews/sessions/${s.body.id}`).set(h)).body)).not.toContain('secret-marking-point');
    const d = await post(`/interviews/sessions/${s.body.id}/complete`, { elapsedSec: 60 });
    expect(d.body.report).toMatchObject({ source: 'live', answered: 1, strengths: ['Live strength'] });
    expect(d.body.report.questions.map((q: any) => q.score)).toEqual([8, 0, 0]);
    expect(d.body.report.questions[1].suggestedAnswer).toBe('Model answer');
  });
  it('builds a plan using only real resources, and a study guide', async () => {
    const p = await post('/prep/plan/generate', { role: 'Backend Developer' });
    expect(p.body).toMatchObject({ source: 'live', targetRole: 'Backend Developer' });
    expect(p.body.weeks.every((w: any) => w.resources.length > 0 && w.resources.every((r: any) => r.title))).toBe(true);
    expect((await post('/learning/guide', { skill: 'Docker' })).body.meta.mode).toBe('live');
  });
  it('falls back clearly when the provider fails, then stops hammering it', async () => {
    broken = true;
    for (let i = 0; i < 4; i++) { const g = await post('/learning/guide', { skill: 'Docker' }); expect(g.body.meta.simulated).toBe(true); expect(g.body.meta.fallbackReason).toBeTruthy(); }
    expect(calls).toHaveLength(3);
  });
  it('respects the daily limit and the user setting', async () => {
    config.ai.dailyPerUser = 1;
    expect((await post('/learning/guide', { skill: 'Docker' })).body.meta.mode).toBe('live');
    expect((await post('/learning/guide', { skill: 'Docker' })).body.meta.fallbackReason).toMatch(/Daily/);
    resetAiLimits(); calls = [];
    await api().put('/api/settings').set(h).send({ ai: { mode: 'mock' } });
    expect((await post('/learning/guide', { skill: 'Docker' })).body.meta.fallbackReason).toMatch(/Settings/);
    expect(calls).toHaveLength(0);
  });
});
