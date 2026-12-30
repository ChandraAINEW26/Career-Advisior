import { aiService } from '../ai/index.js';
import { gradeFor, interviewInsights } from '../ai/mock.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec, Obj } from '../types.js';
import { newId, nowIso, paginate, round, avg } from '../utils.js';
import { getProfile, primaryResume } from './context.js';
import { logActivity, notify } from './notification.service.js';

export const EXPERIENCE_LEVELS = ['Fresher', 'Intern', '0 – 1 Year Experience', '2 – 5 Years Experience', '6 – 9 Years Experience', '10+ Years Experience'];
export const INTERVIEW_TYPES = [{ id: 'general', label: 'General (HR)' }, { id: 'technical', label: 'Technical' }, { id: 'role', label: 'Role Based' }];

function shuffle<T>(a: T[]): T[] { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

export async function options(userId: string) {
  const [profile, roadmaps, resumes] = await Promise.all([getProfile(userId), repo('careerRoadmaps').all(), repo('resumes').find((r) => r.userId === userId)]);
  return { types: INTERVIEW_TYPES, experience: EXPERIENCE_LEVELS, roles: roadmaps.map((r) => r.role), detected: { experience: profile.experienceLevel, role: profile.targetRole, fromResume: resumes.length > 0 } };
}

/** Generated questions carry their marking points; keep those on the server until the report. */
const visible = (s: Rec): Rec => { const { generated: _g, ...rest } = s; return rest; };

export async function createSession(userId: string, c: { type: 'general' | 'technical' | 'role'; role: string; experience: string; mode: 'voice' | 'video' | 'text'; questionCount?: number }) {
  const bank = await repo('interviewQuestions').all();
  const n = Math.min(Math.max(c.questionCount || 12, 3), 15);
  const generated = await aiService.interviewQuestions({ type: c.type, role: c.role, experience: c.experience, count: n }, (await primaryResume(userId))?.sections);
  let pool: Rec[];
  if (generated) pool = generated;
  else if (c.type === 'general') pool = shuffle(bank.filter((q) => q.category === 'hr'));
  else if (c.type === 'technical') pool = [...shuffle(bank.filter((q) => q.category === 'technical')).slice(0, n - 2), ...shuffle(bank.filter((q) => q.category === 'hr')).slice(0, 2)];
  else {
    const roleQs = bank.filter((q) => q.category === 'role' && c.role.toLowerCase().split(/[\s/()]+/).some((w) => w.length > 3 && q.role.toLowerCase().includes(w)));
    const base = roleQs.length ? roleQs : bank.filter((q) => q.category === 'role' && q.role === 'Software Engineer');
    pool = [...shuffle(base), ...shuffle(bank.filter((q) => q.category === 'technical')).slice(0, 4), ...shuffle(bank.filter((q) => q.category === 'hr')).slice(0, 3)];
  }
  const qs = pool.slice(0, n);
  if (!qs.length) throw badRequest('No questions available for this configuration');
  return visible(await repo('interviewSessions').insert({
    id: newId('is'), userId, type: c.type, role: c.role, experience: c.experience, mode: c.mode, status: 'in_progress',
    questions: qs.map((q) => ({ questionId: q.id, text: q.question, category: q.category })), answers: [], currentIndex: 0, elapsedSec: 0, startedAt: nowIso(), completedAt: null, reportId: null, source: generated ? 'live' : 'mock', generated: generated || null,
  }));
}
async function ownSession(userId: string, id: string) {
  const s = await repo('interviewSessions').get(id);
  if (!s) throw notFound('Interview session');
  if (s.userId !== userId) throw forbidden();
  return s;
}
export const getSession = async (userId: string, id: string) => visible(await ownSession(userId, id));
export async function listSessions(userId: string) { return (await repo('interviewSessions').find((s) => s.userId === userId)).sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map(visible); }
export async function saveAnswer(userId: string, id: string, a: { questionId: string; transcript: string; durationSec: number; skipped?: boolean; currentIndex?: number; elapsedSec?: number }) {
  const s = await ownSession(userId, id);
  if (s.status === 'completed') throw badRequest('Interview already completed');
  if (!s.questions.some((q: any) => q.questionId === a.questionId)) throw badRequest('Question is not part of this session');
  const answers = s.answers.filter((x: any) => x.questionId !== a.questionId);
  answers.push({ questionId: a.questionId, transcript: a.transcript, durationSec: a.durationSec, skipped: !!a.skipped, answeredAt: nowIso() });
  return visible((await repo('interviewSessions').update(id, { answers, currentIndex: a.currentIndex ?? s.currentIndex, elapsedSec: a.elapsedSec ?? s.elapsedSec }))!);
}
export async function updateProgress(userId: string, id: string, p: { status?: 'in_progress' | 'paused'; currentIndex?: number; elapsedSec?: number }) {
  const s = await ownSession(userId, id);
  if (s.status === 'completed') throw badRequest('Interview already completed');
  return visible((await repo('interviewSessions').update(id, { ...(p.status ? { status: p.status } : {}), ...(p.currentIndex !== undefined ? { currentIndex: p.currentIndex } : {}), ...(p.elapsedSec !== undefined ? { elapsedSec: p.elapsedSec } : {}) }))!);
}

export async function complete(userId: string, id: string, elapsedSec?: number) {
  const s = await ownSession(userId, id);
  if (s.status === 'completed' && s.reportId) return { session: visible(s), report: await repo('interviewReports').get(s.reportId) };
  const bank = new Map<string, Rec>([...(await repo('interviewQuestions').all()), ...(s.generated || [])].map((q: Rec) => [q.id, q]));
  const per: Obj[] = new Array(s.questions.length);
  const evaluate = async (i: number) => {
    const sq = s.questions[i];
    const q = bank.get(sq.questionId)!;
    const ans = s.answers.find((a: any) => a.questionId === sq.questionId);
    const ev = await aiService.evaluateAnswer(q, ans && !ans.skipped ? ans.transcript : '', ans?.durationSec || 0, { role: s.role, experience: s.experience });
    per[i] = { aiMeta: ev.meta, questionId: q.id, order: i + 1, text: q.question, category: q.category, score: ev.data.score, status: ev.data.status, durationSec: ans?.durationSec || 0, transcript: ans?.transcript || '', suggestedAnswer: ev.data.suggestedAnswer, feedback: ev.data.feedback, improvements: ev.data.improvements, wordCount: ev.data.wordCount, missingKeywords: ev.data.missingKeywords, answered: !!ans && !ans.skipped && ans.transcript.trim().length > 2 };
  };
  // Four at a time keeps the wait short without tripping provider rate limits.
  let nextQ = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (nextQ < s.questions.length) await evaluate(nextQ++); }));
  // Call the report live only if every answer the candidate gave was scored by the live model.
  const sourceMeta = per.find((p) => p.answered && p.aiMeta.simulated)?.aiMeta || per.find((p) => p.aiMeta.mode === 'live')?.aiMeta || per[0].aiMeta;
  per.forEach((p) => { delete p.aiMeta; });
  const durationSec = elapsedSec ?? s.elapsedSec ?? 0;
  const overall = Math.round(avg(per.map((p) => p.score)) * 10);
  const insights = interviewInsights(per, durationSec);
  const narr = (await aiService.interviewNarrative(per, insights, s.role)).data;
  const report = await repo('interviewReports').insert({
    id: newId('ir'), userId, sessionId: s.id, type: s.type, mode: s.mode, role: s.role, experience: s.experience, overallScore: overall, grade: gradeFor(overall), durationSec,
    totalQuestions: per.length, answered: per.filter((p) => p.answered).length, correct: per.filter((p) => p.status === 'Correct').length, partial: per.filter((p) => p.status === 'Partial').length, wrong: per.filter((p) => p.status === 'Wrong').length,
    questions: per, insights, ...narr, createdAt: nowIso(), source: sourceMeta?.mode || 'mock', aiMeta: sourceMeta,
  });
  const session = await repo('interviewSessions').update(id, { status: 'completed', completedAt: nowIso(), elapsedSec: durationSec, reportId: report.id });
  await logActivity(userId, { type: 'interview', title: 'Completed mock interview', subtitle: `${s.role} – ${INTERVIEW_TYPES.find((t) => t.id === s.type)?.label} (${overall}%)`, link: `/reports/interview/${report.id}` });
  await notify(userId, { type: 'assessment', title: 'Interview report ready', message: `Your ${s.role} mock interview scored ${overall}% (${report.grade}).`, link: `/reports/interview/${report.id}` });
  return { session: visible(session!), report };
}
export async function listReports(userId: string) { return (await repo('interviewReports').find((r) => r.userId === userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(({ questions, ...r }) => ({ ...r, questionCount: questions.length })); }
export async function getReport(userId: string, id: string) {
  const r = await repo('interviewReports').get(id);
  if (!r) throw notFound('Report');
  if (r.userId !== userId) throw forbidden();
  return r;
}
export async function deleteReport(userId: string, id: string) {
  const r = await getReport(userId, id);
  await repo('interviewReports').remove(id);
  await repo('interviewSessions').remove(r.sessionId);
  return true;
}
export async function retake(userId: string, reportId: string) {
  const r = await getReport(userId, reportId);
  return createSession(userId, { type: r.type, role: r.role, experience: r.experience, mode: r.mode, questionCount: r.totalQuestions });
}

/** Unified list for "My Interview Preparation Reports" (interview + code test). */
export async function allReports(userId: string, q: { q?: string; kind?: string; role?: string; experience?: string; sort?: string; page?: number; pageSize?: number }) {
  const [iv, cd] = await Promise.all([repo('interviewReports').find((r) => r.userId === userId), repo('codingReports').find((r) => r.userId === userId)]);
  const rows = [
    ...iv.map((r) => ({ id: r.id, kind: r.mode === 'video' ? 'Video Interview' : 'Audio Interview', category: 'interview', role: r.role, experience: r.experience, createdAt: r.createdAt, durationSec: r.durationSec, score: r.overallScore, grade: r.grade, link: `/reports/interview/${r.id}` })),
    ...cd.map((r) => ({ id: r.id, kind: 'Code Test', category: 'code', role: r.role, experience: r.experience, createdAt: r.createdAt, durationSec: r.durationSec, score: r.score, grade: r.grade, link: `/reports/code/${r.id}` })),
  ];
  const stats = { total: rows.length, excellent: rows.filter((r) => r.score >= 85).length, good: rows.filter((r) => r.score >= 70 && r.score < 85).length, needsImprovement: rows.filter((r) => r.score < 70).length };
  const text = (q.q || '').toLowerCase();
  let items = rows.filter((r) => (!text || `${r.kind} ${r.role}`.toLowerCase().includes(text)) && (!q.kind || r.kind === q.kind || r.category === q.kind) && (!q.role || r.role === q.role) && (!q.experience || r.experience === q.experience));
  items = items.sort((a, b) => (q.sort === 'score' ? b.score - a.score : q.sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
  return { ...paginate(items, q.page || 1, q.pageSize || 10), stats, facets: { roles: [...new Set(rows.map((r) => r.role))].sort(), experience: [...new Set(rows.map((r) => r.experience))].sort() }, avg: round(avg(rows.map((r) => r.score))) };
}
